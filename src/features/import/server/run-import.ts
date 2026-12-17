import "server-only";
import { createHash } from "node:crypto";
import { getPool } from "@/shared/db/pools";
import { SHEETS } from "../constants";
import type { ImportSummary } from "../types";
import { ImportError } from "./errors";
import {
  findPreviousRun,
  markFailed,
  readCompanies,
  readExisting,
  saveResults,
  storeRawCopy,
} from "./load";
import { parseWorkbook } from "./parse-workbook";
import { validateWorkbook } from "./validate";

export const CLEAR_COMMAND =
  "docker compose exec -T db psql -U postgres -d excel_import < db/maintenance/clear-import-data.sql";

async function duplicateError(sha256: string): Promise<ImportError> {
  const previous = await findPreviousRun(getPool("import_admin"), sha256);
  const when = previous
    ? `${previous.uploaded_at.toLocaleString("en-GB", { timeZone: "UTC" })} UTC`
    : "earlier";
  return new ImportError(
    "duplicate_file",
    `This exact file was already imported on ${when}${previous ? ` (as ${previous.file_name})` : ""}. Nothing was changed. To import it again, clear the imported data first.`,
    409,
    { clearCommand: CLEAR_COMMAND },
  );
}

export async function importWorkbook(file: {
  name: string;
  bytes: Buffer;
}): Promise<ImportSummary> {
  const pool = getPool("import_admin");
  const sha256 = createHash("sha256").update(file.bytes).digest("hex");

  // Cheap checks first: the same file twice, then a file that cannot be read.
  if (await findPreviousRun(pool, sha256)) throw await duplicateError(sha256);
  const sheets = await parseWorkbook(file.bytes);

  const companies = await readCompanies(pool);
  let runId: string;
  try {
    runId = await storeRawCopy(
      pool,
      { name: file.name, size: file.bytes.length, sha256, bytes: file.bytes },
      sheets,
      companies,
    );
  } catch (error) {
    // Two uploads of the same file at the same moment: the unique index lets
    // only one through.
    if ((error as { code?: string }).code === "23505") throw await duplicateError(sha256);
    throw error;
  }

  try {
    const result = validateWorkbook({
      sheets,
      existing: await readExisting(pool),
      companyCodes: new Set(companies.keys()),
      today: new Date().toISOString().slice(0, 10),
    });
    await saveResults(pool, runId, result, companies);

    return {
      sheets: SHEETS.map((sheet) => {
        const accepted = result[sheet];
        const cleaned = accepted.filter((row) => row.cleanNote).length;
        return {
          sheet,
          received: sheets[sheet].length,
          loaded: accepted.length - cleaned,
          cleaned,
          rejected: result.rejected.filter((row) => row.sheet === sheet).length,
        };
      }),
    };
  } catch (error) {
    console.error("Import failed while saving rows:", error);
    await markFailed(
      pool,
      runId,
      error instanceof Error ? error.message : "unknown error",
    ).catch(() => undefined);
    throw new ImportError(
      "load_failed",
      "The import stopped while saving the rows, so no rows from this file were loaded. Your file was kept. Please try again.",
      500,
    );
  }
}

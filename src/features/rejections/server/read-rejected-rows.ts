import "server-only";
import { SHEET_HEADERS } from "@/shared/config/sheet-headers";
import { getPool, type DbLogin } from "@/shared/db/pools";
import type { SheetName } from "@/shared/types/sheet";
import type { RejectedRow } from "../types";

type DbRow = {
  sheet: SheetName;
  row_number: number;
  reason: string;
  cells: Record<string, unknown>;
};

// Dates are stored in the raw copy as ISO timestamps; show them as read.
function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  const date = /^(\d{4}-\d{2}-\d{2})T00:00:00\.000Z$/.exec(text);
  if (date) return date[1];
  // Quote anything a comma or stray space would make hard to read.
  return /[,"]/.test(text) || text !== text.trim() ? JSON.stringify(text) : text;
}

function formatRaw(sheet: SheetName, cells: Record<string, unknown>): string {
  return SHEET_HEADERS[sheet]
    .filter((key) => key !== "company_code")
    .map((key) => formatCell(cells[key]))
    .join(", ");
}

// Runs as the company's own database login, so row-level security keeps the
// other company's rejections (and the ones naming no company) out.
export async function readRejectedRows(login: DbLogin): Promise<RejectedRow[]> {
  const { rows } = await getPool(login).query<DbRow>(
    `select r.sheet, r.row_number, r.reason, w.cells
       from rejected_rows r
       join raw_rows w
         on w.import_run_id = r.import_run_id
        and w.sheet = r.sheet
        and w.row_number = r.row_number
      order by array_position(array['customers','invoices','payments'], r.sheet),
               r.row_number`,
  );
  return rows.map((row) => ({
    sheet: row.sheet,
    row: row.row_number,
    reason: row.reason,
    rawValues: formatRaw(row.sheet, row.cells),
  }));
}

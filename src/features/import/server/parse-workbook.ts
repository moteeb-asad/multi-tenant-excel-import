import ExcelJS from "exceljs";
import type { SheetName } from "@/shared/types/sheet";
import { MAX_ROWS_PER_SHEET, SHEETS, SHEET_COLUMNS } from "../constants";
import { ImportError } from "./errors";

export type Cell = string | number | boolean | Date | null;

// cells is keyed by the expected column name. Values are exactly as the
// workbook holds them: no trimming, no case changes, no number parsing.
export type RawRow = { rowNumber: number; cells: Record<string, Cell> };
export type RawSheets = Record<SheetName, RawRow[]>;

// Every .xlsx file is a zip file, and every zip file starts with these bytes.
function looksLikeZip(bytes: Buffer): boolean {
  return (
    bytes.length > 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

function plain(value: unknown): Cell {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "object") {
    const object = value as Record<string, unknown>;
    if ("result" in object) return plain(object.result); // formula: its value
    if (Array.isArray(object.richText)) {
      return object.richText
        .map((part: { text?: string }) => part.text ?? "")
        .join("");
    }
    if ("text" in object) return String(object.text); // hyperlink
    if ("error" in object) return String(object.error);
  }
  return String(value);
}

function isBlank(cell: Cell): boolean {
  return cell === null || (typeof cell === "string" && cell.trim() === "");
}

const normalise = (name: string) => name.trim().toLowerCase();

export async function parseWorkbook(bytes: Buffer): Promise<RawSheets> {
  if (!looksLikeZip(bytes)) {
    throw new ImportError(
      "unreadable_file",
      "This is not a real Excel (.xlsx) file. Open it in Excel and save it as .xlsx, then try again.",
      400,
    );
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer);
  } catch {
    throw new ImportError(
      "unreadable_file",
      "This file could not be read. It may be damaged or password protected. Save an unprotected copy as .xlsx and try again.",
      400,
    );
  }

  const sheets = { customers: [], invoices: [], payments: [] } as RawSheets;

  for (const name of SHEETS) {
    const worksheet = workbook.worksheets.find(
      (sheet) => normalise(sheet.name) === name,
    );
    if (!worksheet) {
      const found = workbook.worksheets.map((sheet) => `"${sheet.name}"`).join(", ");
      throw new ImportError(
        "missing_sheet",
        `The workbook has no "${name}" sheet. Sheets found: ${found || "none"}.`,
        400,
      );
    }
    if (worksheet.rowCount > MAX_ROWS_PER_SHEET + 1) {
      throw new ImportError(
        "too_many_rows",
        `The "${name}" sheet has more than ${MAX_ROWS_PER_SHEET} rows, which is more than this import accepts.`,
        400,
      );
    }

    // Find each expected column by its header text.
    const columnOf = new Map<string, number>();
    worksheet.getRow(1).eachCell((cell, column) => {
      const header = plain(cell.value);
      if (typeof header === "string") columnOf.set(normalise(header), column);
    });
    const missing = SHEET_COLUMNS[name].filter((column) => !columnOf.has(column));
    if (missing.length > 0) {
      throw new ImportError(
        "missing_columns",
        `The "${name}" sheet is missing the column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}.`,
        400,
      );
    }

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const cells: Record<string, Cell> = {};
      for (const column of SHEET_COLUMNS[name]) {
        cells[column] = plain(row.getCell(columnOf.get(column)!).value);
      }
      // Rows with nothing in them are spacing, not data.
      if (Object.values(cells).every(isBlank)) continue;
      sheets[name].push({ rowNumber, cells });
    }
  }

  if (SHEETS.every((name) => sheets[name].length === 0)) {
    throw new ImportError(
      "no_rows",
      "The workbook has the right sheets but no data rows.",
      400,
    );
  }
  return sheets;
}

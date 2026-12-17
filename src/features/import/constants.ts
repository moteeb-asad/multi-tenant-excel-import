import { SHEET_HEADERS } from "@/shared/config/sheet-headers";
import type { SheetName } from "@/shared/types/sheet";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// Stops a small file that expands into a huge sheet from using all the memory.
export const MAX_ROWS_PER_SHEET = 20_000;

export const SHEETS: readonly SheetName[] = ["customers", "invoices", "payments"];

// The columns each sheet must have, matched by header name (any order, any case).
export const SHEET_COLUMNS = SHEET_HEADERS;

export const PAYMENT_METHODS = ["cash", "card", "bank transfer", "benefit pay"] as const;

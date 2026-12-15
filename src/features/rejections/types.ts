import type { SheetName } from "@/shared/types/sheet";

export type RejectedRow = {
  sheet: SheetName;
  row: number;
  /** Plain-English reason the row was not loaded. */
  reason: string;
  /** The values exactly as they were in the file. */
  rawValues: string;
};

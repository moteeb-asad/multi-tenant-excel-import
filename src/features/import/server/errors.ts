// An import problem the user can understand and fix. Anything else that goes
// wrong is a bug and is reported as a generic failure.
export type ImportErrorCode =
  | "no_file"
  | "wrong_type"
  | "too_large"
  | "empty_file"
  | "unreadable_file"
  | "missing_sheet"
  | "missing_columns"
  | "too_many_rows"
  | "no_rows"
  | "duplicate_file"
  | "load_failed";

export class ImportError extends Error {
  constructor(
    readonly code: ImportErrorCode,
    message: string,
    readonly status: number,
    readonly details: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ImportError";
  }
}

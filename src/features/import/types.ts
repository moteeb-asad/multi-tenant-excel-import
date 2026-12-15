export type SheetName = "customers" | "invoices" | "payments";

export type SheetSummary = {
  sheet: SheetName;
  received: number;
  loaded: number;
  cleaned: number;
  rejected: number;
};

export type ImportSummary = {
  sheets: SheetSummary[];
};

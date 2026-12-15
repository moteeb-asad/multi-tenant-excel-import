import type { ImportSummary } from "../types";

export const SAMPLE_SUMMARY: ImportSummary = {
  sheets: [
    { sheet: "customers", received: 45, loaded: 40, cleaned: 0, rejected: 5 },
    { sheet: "invoices", received: 132, loaded: 120, cleaned: 1, rejected: 11 },
    { sheet: "payments", received: 90, loaded: 85, cleaned: 0, rejected: 8 },
  ],
};

import type { RejectedRow } from "../types";

export const SAMPLE_REJECTED_ROWS: RejectedRow[] = [
  { sheet: "customers", row: 23, reason: "Phone 12345 is not a valid Bahrain number. It needs +973 and 8 digits.", rawValues: "B-C021, Noor Kitchen W.L.L., 12345, 2025-07-02" },
  { sheet: "customers", row: 46, reason: "Looks like a duplicate of B-C006. Same name and phone once spaces and capitals are ignored.", rawValues: 'B-C022, "  ZAINAB KITCHEN W.L.L. ", +973 33081157, 2025-09-04' },
  { sheet: "invoices", row: 119, reason: "Invoice date 2027-03-01 is in the future.", rawValues: "B-INV-6002, B-C003, 2027-03-01, 2027-03-31, 100, 10, 110, BHD" },
  { sheet: "payments", row: 8, reason: "Payment amount is 0.000. A payment must be more than zero.", rawValues: "B-PAY-9005, B-INV-5001, 2026-01-17, 0, cash" },
  { sheet: "payments", row: 19, reason: 'Payment method "crypto" is not accepted. Use cash, card, bank transfer or benefit pay.', rawValues: "B-PAY-9006, B-INV-5001, 2026-01-17, 10, crypto" },
  { sheet: "payments", row: 24, reason: "Paid on 2026-01-09, before the invoice date 2026-01-12.", rawValues: "B-PAY-9004, B-INV-5001, 2026-01-09, 10, cash" },
  { sheet: "payments", row: 31, reason: "Invoice B-INV-9999 was not found.", rawValues: "B-PAY-9001, B-INV-9999, 2026-01-17, 10, cash" },
  { sheet: "payments", row: 51, reason: "Duplicate of row 45. Payment B-PAY-0001 is already loaded.", rawValues: "B-PAY-0001, B-INV-5001, 2026-01-15, 2118.934, cash" },
  { sheet: "payments", row: 56, reason: "Invoice A-INV-1001 was not found for this company.", rawValues: "B-PAY-9002, A-INV-1001, 2026-01-17, 10, cash" },
];

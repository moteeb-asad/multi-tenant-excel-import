import type { SheetName } from "@/shared/types/sheet";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// Stops a small file that expands into a huge sheet from using all the memory.
export const MAX_ROWS_PER_SHEET = 20_000;

export const SHEETS: readonly SheetName[] = ["customers", "invoices", "payments"];

// The columns each sheet must have, matched by header name (any order, any case).
export const SHEET_COLUMNS: Record<SheetName, readonly string[]> = {
  customers: ["company_code", "customer_id", "customer_name", "phone", "created_on"],
  invoices: [
    "company_code",
    "invoice_no",
    "customer_id",
    "invoice_date",
    "due_date",
    "amount_ex_vat_bhd",
    "vat_bhd",
    "total_bhd",
    "currency",
  ],
  payments: ["company_code", "payment_id", "invoice_no", "paid_on", "amount_bhd", "method"],
};

export const PAYMENT_METHODS = ["cash", "card", "bank transfer", "benefit pay"] as const;

import type { SheetName } from "../types/sheet";

// The columns of each sheet in the order the file has them. Shared so the
// import and the rejected-rows view agree on names and order.
export const SHEET_HEADERS: Record<SheetName, readonly string[]> = {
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

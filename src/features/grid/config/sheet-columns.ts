import type { SheetName } from "@/shared/types/sheet";
import type { Column } from "../types";

export const SHEET_COLUMNS: Record<SheetName, Column[]> = {
  customers: [
    { key: "customer_id", mono: true },
    { key: "customer_name" },
    { key: "phone", mono: true },
    { key: "created_on", mono: true },
  ],
  invoices: [
    { key: "invoice_no", mono: true },
    { key: "customer_id", mono: true },
    { key: "invoice_date", mono: true },
    { key: "due_date", mono: true },
    { key: "amount_ex_vat_bhd", align: "right", mono: true, format: "bhd" },
    { key: "vat_bhd", align: "right", mono: true, format: "bhd" },
    { key: "total_bhd", align: "right", mono: true, format: "bhd" },
  ],
  payments: [
    { key: "payment_id", mono: true },
    { key: "invoice_no", mono: true },
    { key: "paid_on", mono: true },
    { key: "amount_bhd", align: "right", mono: true, format: "bhd" },
    { key: "method" },
  ],
};

export const SHEET_ORDER: SheetName[] = ["customers", "invoices", "payments"];

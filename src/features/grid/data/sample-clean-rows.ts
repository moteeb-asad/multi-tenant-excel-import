import type { SheetName } from "@/shared/types/sheet";
import type { CleanRow } from "../types";

export const SAMPLE_CLEAN_ROWS: Record<SheetName, CleanRow[]> = {
  customers: [
    { row: 24, status: "loaded", values: { customer_id: "B-C001", customer_name: "Reem Foods W.L.L.", phone: "+973 39489819", created_on: "2025-01-23" } },
    { row: 25, status: "loaded", values: { customer_id: "B-C002", customer_name: "Hala Kitchen W.L.L.", phone: "+973 33082724", created_on: "2025-09-22" } },
    { row: 26, status: "loaded", values: { customer_id: "B-C003", customer_name: "Reem Stores W.L.L.", phone: "+973 39482958", created_on: "2025-02-26" } },
    { row: 27, status: "loaded", values: { customer_id: "B-C004", customer_name: "Noor Contracting W.L.L.", phone: "+973 34840516", created_on: "2025-11-04" } },
  ],
  invoices: [
    { row: 66, status: "loaded", values: { invoice_no: "B-INV-5001", customer_id: "B-C019", invoice_date: "2026-01-12", due_date: "2026-02-11", amount_ex_vat_bhd: 1926.304, vat_bhd: 192.63, total_bhd: 2118.934 } },
    { row: 67, status: "loaded", values: { invoice_no: "B-INV-5002", customer_id: "B-C002", invoice_date: "2026-01-08", due_date: "2026-02-07", amount_ex_vat_bhd: 1147.815, vat_bhd: 114.782, total_bhd: 1262.597 } },
    { row: 70, status: "loaded", values: { invoice_no: "B-INV-5003", customer_id: "B-C019", invoice_date: "2026-03-27", due_date: "2026-04-26", amount_ex_vat_bhd: 202.439, vat_bhd: 20.244, total_bhd: 222.683 } },
    { row: 88, status: "cleaned", why: "Amounts were text with commas. Converted to numbers. VAT is exactly 10%.", values: { invoice_no: "B-INV-6001", customer_id: "B-C002", invoice_date: "2026-05-10", due_date: "2026-06-09", amount_ex_vat_bhd: 1200.5, vat_bhd: 120.05, total_bhd: 1320.55 } },
  ],
  payments: [
    { row: 45, status: "loaded", values: { payment_id: "B-PAY-0001", invoice_no: "B-INV-5001", paid_on: "2026-01-15", amount_bhd: 2118.934, method: "cash" } },
    { row: 46, status: "loaded", values: { payment_id: "B-PAY-0002", invoice_no: "B-INV-5002", paid_on: "2026-02-04", amount_bhd: 1262.597, method: "benefit pay" } },
    { row: 47, status: "loaded", values: { payment_id: "B-PAY-0003", invoice_no: "B-INV-5003", paid_on: "2026-04-07", amount_bhd: 222.683, method: "bank transfer" } },
    { row: 48, status: "loaded", values: { payment_id: "B-PAY-0004", invoice_no: "B-INV-5004", paid_on: "2026-02-23", amount_bhd: 1333.153, method: "cash" } },
  ],
};

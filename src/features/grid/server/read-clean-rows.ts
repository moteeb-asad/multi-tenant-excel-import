import "server-only";
import { getPool, type DbLogin } from "@/shared/db/pools";
import type { SheetName } from "@/shared/types/sheet";
import type { CleanRow } from "../types";

type DbRow = {
  source_row: number;
  status: "loaded" | "cleaned";
  clean_note: string | null;
  [column: string]: unknown;
};

// Money is stored as whole fils; the grid shows BHD.
const fromFils = (fils: string) => Number(fils) / 1000;

const QUERIES: Record<SheetName, string> = {
  customers: `select customer_id, customer_name, phone,
                     to_char(created_on, 'YYYY-MM-DD') as created_on,
                     source_row, status, clean_note
                from customers order by source_row`,
  invoices: `select invoice_no, customer_id,
                    to_char(invoice_date, 'YYYY-MM-DD') as invoice_date,
                    to_char(due_date, 'YYYY-MM-DD') as due_date,
                    amount_ex_vat_fils::text, vat_fils::text, total_fils::text,
                    source_row, status, clean_note
               from invoices order by source_row`,
  payments: `select payment_id, invoice_no,
                    to_char(paid_on, 'YYYY-MM-DD') as paid_on,
                    amount_fils::text, method,
                    source_row, status, clean_note
               from payments order by source_row`,
};

function toValues(sheet: SheetName, row: DbRow): CleanRow["values"] {
  switch (sheet) {
    case "customers":
      return {
        customer_id: String(row.customer_id),
        customer_name: String(row.customer_name),
        phone: String(row.phone),
        created_on: String(row.created_on),
      };
    case "invoices":
      return {
        invoice_no: String(row.invoice_no),
        customer_id: String(row.customer_id),
        invoice_date: String(row.invoice_date),
        due_date: String(row.due_date),
        amount_ex_vat_bhd: fromFils(String(row.amount_ex_vat_fils)),
        vat_bhd: fromFils(String(row.vat_fils)),
        total_bhd: fromFils(String(row.total_fils)),
      };
    case "payments":
      return {
        payment_id: String(row.payment_id),
        invoice_no: String(row.invoice_no),
        paid_on: String(row.paid_on),
        amount_bhd: fromFils(String(row.amount_fils)),
        method: String(row.method),
      };
  }
}

// Runs as the company's own database login, so row-level security decides
// which rows come back. There is no company filter in these queries on purpose.
export async function readCleanRows(
  login: DbLogin,
): Promise<Record<SheetName, CleanRow[]>> {
  const pool = getPool(login);
  const sheets = Object.keys(QUERIES) as SheetName[];
  const results = await Promise.all(
    sheets.map((sheet) => pool.query<DbRow>(QUERIES[sheet])),
  );

  const out = {} as Record<SheetName, CleanRow[]>;
  sheets.forEach((sheet, i) => {
    out[sheet] = results[i].rows.map((row) => ({
      row: row.source_row,
      status: row.status,
      ...(row.clean_note ? { why: row.clean_note } : {}),
      values: toValues(sheet, row),
    }));
  });
  return out;
}

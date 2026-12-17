import "server-only";
import type { Pool, PoolClient } from "pg";
import type { SheetName } from "@/shared/types/sheet";
import { SHEETS } from "../constants";
import type { RawSheets } from "./parse-workbook";
import type { ExistingData, ValidationResult } from "./validate";

export type CompanyIds = ReadonlyMap<string, string>; // code -> id

export type StoredFile = {
  name: string;
  size: number;
  sha256: string;
  bytes: Buffer;
};

export async function readCompanies(pool: Pool): Promise<CompanyIds> {
  const { rows } = await pool.query<{ id: string; code: string }>(
    "select id, code from companies",
  );
  return new Map(rows.map((row) => [row.code, row.id]));
}

// Step 1: keep the file and every row exactly as received, before any
// cleaning. Committed on its own, so it survives if the next step fails.
// Throws a pg error with code 23505 if this file was already imported.
export async function storeRawCopy(
  pool: Pool,
  file: StoredFile,
  sheets: RawSheets,
  companies: CompanyIds,
): Promise<string> {
  const rawRows = SHEETS.flatMap((sheet) =>
    sheets[sheet].map((row) => {
      const code = row.cells.company_code;
      const asText = code === null ? null : String(code);
      return {
        sheet,
        row_number: row.rowNumber,
        company_code: asText,
        // Only used to decide who may see the row. The text above stays as received.
        company_id: asText === null ? null : (companies.get(asText.trim().toUpperCase()) ?? null),
        cells: row.cells,
      };
    }),
  );

  const client = await pool.connect();
  try {
    await client.query("begin");
    const { rows } = await client.query<{ id: string }>(
      `insert into import_runs (file_name, file_size_bytes, file_sha256, file_bytes)
       values ($1, $2, $3, $4) returning id`,
      [file.name, file.size, file.sha256, file.bytes],
    );
    const runId = rows[0].id;
    await client.query(
      `insert into raw_rows (import_run_id, sheet, row_number, company_code, company_id, cells)
       select $2::uuid, r.sheet, r.row_number, r.company_code, r.company_id, r.cells
         from jsonb_to_recordset($1::jsonb)
           as r(sheet text, row_number int, company_code text, company_id uuid, cells jsonb)`,
      [JSON.stringify(rawRows), runId],
    );
    await client.query("commit");
    return runId;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

// What is already in the database, so a second, different file cannot load a
// customer, invoice or payment that is already there.
export async function readExisting(pool: Pool): Promise<ExistingData> {
  const [customers, invoices, payments] = await Promise.all([
    pool.query<{ code: string; customer_id: string; customer_name: string; phone: string }>(
      "select c.code, x.customer_id, x.customer_name, x.phone from customers x join companies c on c.id = x.company_id",
    ),
    pool.query<{ code: string; invoice_no: string; total_fils: string; invoice_date: string }>(
      `select c.code, x.invoice_no, x.total_fils::text, to_char(x.invoice_date, 'YYYY-MM-DD') as invoice_date
         from invoices x join companies c on c.id = x.company_id`,
    ),
    pool.query<{ code: string; payment_id: string; invoice_no: string; amount_fils: string }>(
      `select c.code, x.payment_id, x.invoice_no, x.amount_fils::text
         from payments x join companies c on c.id = x.company_id`,
    ),
  ]);

  const paidFils = new Map<string, number>();
  for (const row of payments.rows) {
    const k = `${row.code}|${row.invoice_no}`;
    paidFils.set(k, (paidFils.get(k) ?? 0) + Number(row.amount_fils));
  }
  return {
    customers: new Set(customers.rows.map((r) => `${r.code}|${r.customer_id}`)),
    people: new Map(
      customers.rows.map((r) => [
        `${r.code}|${r.customer_name.toLowerCase()}|${r.phone}`,
        r.customer_id,
      ]),
    ),
    invoices: new Map(
      invoices.rows.map((r) => [
        `${r.code}|${r.invoice_no}`,
        { totalFils: Number(r.total_fils), date: r.invoice_date },
      ]),
    ),
    payments: new Set(payments.rows.map((r) => `${r.code}|${r.payment_id}`)),
    paidFils,
  };
}

async function insertAccepted(
  client: PoolClient,
  table: "customers" | "invoices" | "payments",
  runId: string,
  rows: object[],
) {
  if (rows.length === 0) return;
  const columns = {
    customers:
      "company_id uuid, customer_id text, customer_name text, phone text, created_on date",
    invoices:
      "company_id uuid, invoice_no text, customer_id text, invoice_date date, due_date date, amount_ex_vat_fils bigint, vat_fils bigint, total_fils bigint, currency text",
    payments:
      "company_id uuid, payment_id text, invoice_no text, paid_on date, amount_fils bigint, method text",
  }[table];
  const names = columns.split(", ").map((column) => column.split(" ")[0]);
  const list = names.join(", ");
  await client.query(
    `insert into ${table} (${list}, status, clean_note, import_run_id, source_row)
     select ${names.map((n) => `r.${n}`).join(", ")}, r.status, r.clean_note, $2::uuid, r.source_row
       from jsonb_to_recordset($1::jsonb)
         as r(${columns}, status text, clean_note text, source_row int)`,
    [JSON.stringify(rows), runId],
  );
}

// Step 2: save the accepted rows and the rejected rows with their reasons, and
// mark the run completed, all in one transaction. All or nothing.
export async function saveResults(
  pool: Pool,
  runId: string,
  result: ValidationResult,
  companies: CompanyIds,
): Promise<void> {
  const accepted = <T extends object>(
    rows: { rowNumber: number; companyCode: string; data: T; cleanNote: string | null }[],
  ) =>
    rows.map((row) => ({
      company_id: companies.get(row.companyCode),
      ...row.data,
      status: row.cleanNote ? "cleaned" : "loaded",
      clean_note: row.cleanNote,
      source_row: row.rowNumber,
    }));

  const client = await pool.connect();
  try {
    await client.query("begin");
    // Parents before children: invoices need customers, payments need invoices.
    await insertAccepted(client, "customers", runId, accepted(result.customers));
    await insertAccepted(client, "invoices", runId, accepted(result.invoices));
    await insertAccepted(client, "payments", runId, accepted(result.payments));
    if (result.rejected.length > 0) {
      await client.query(
        `insert into rejected_rows (import_run_id, sheet, row_number, company_id, reason)
         select $2::uuid, r.sheet, r.row_number, r.company_id, r.reason
           from jsonb_to_recordset($1::jsonb)
             as r(sheet text, row_number int, company_id uuid, reason text)`,
        [
          JSON.stringify(
            result.rejected.map((row) => ({
              sheet: row.sheet satisfies SheetName,
              row_number: row.rowNumber,
              company_id: row.companyCode ? (companies.get(row.companyCode) ?? null) : null,
              reason: row.reason,
            })),
          ),
          runId,
        ],
      );
    }
    await client.query("update import_runs set status = 'completed' where id = $1", [runId]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function markFailed(pool: Pool, runId: string, message: string) {
  await pool.query("update import_runs set status = 'failed', error = $2 where id = $1", [
    runId,
    message.slice(0, 500),
  ]);
}

export async function findPreviousRun(pool: Pool, sha256: string) {
  const { rows } = await pool.query<{ file_name: string; uploaded_at: Date }>(
    `select file_name, uploaded_at from import_runs
      where file_sha256 = $1 and status <> 'failed'
      order by uploaded_at limit 1`,
    [sha256],
  );
  return rows[0] ?? null;
}

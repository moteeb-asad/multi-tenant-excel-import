import { describe, expect, it } from "vitest";
import type { Cell, RawRow, RawSheets } from "./parse-workbook";
import {
  validateWorkbook,
  type ExistingData,
  type ValidationResult,
} from "./validate";

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const NONE: ExistingData = {
  customers: new Set(),
  people: new Map(),
  invoices: new Map(),
  payments: new Set(),
  paidFils: new Map(),
};

function rows(columns: string[], data: Cell[][], first = 2): RawRow[] {
  return data.map((values, i) => ({
    rowNumber: first + i,
    cells: Object.fromEntries(columns.map((c, j) => [c, values[j] ?? null])),
  }));
}
const CUSTOMER_COLS = ["company_code", "customer_id", "customer_name", "phone", "created_on"];
const INVOICE_COLS = [
  "company_code", "invoice_no", "customer_id", "invoice_date", "due_date",
  "amount_ex_vat_bhd", "vat_bhd", "total_bhd", "currency",
];
const PAYMENT_COLS = ["company_code", "payment_id", "invoice_no", "paid_on", "amount_bhd", "method"];

const goodCustomer = (over: Partial<Record<string, Cell>> = {}): Cell[] => {
  const base: Record<string, Cell> = {
    company_code: "ALPHA", customer_id: "A-C001", customer_name: "Acme W.L.L.",
    phone: "+973 35798914", created_on: d("2025-01-01"), ...over,
  };
  return CUSTOMER_COLS.map((c) => base[c]);
};
const goodInvoice = (over: Partial<Record<string, Cell>> = {}): Cell[] => {
  const base: Record<string, Cell> = {
    company_code: "ALPHA", invoice_no: "A-INV-1", customer_id: "A-C001",
    invoice_date: d("2026-05-10"), due_date: d("2026-06-09"),
    amount_ex_vat_bhd: 100, vat_bhd: 10, total_bhd: 110, currency: "BHD", ...over,
  };
  return INVOICE_COLS.map((c) => base[c]);
};
const goodPayment = (over: Partial<Record<string, Cell>> = {}): Cell[] => {
  const base: Record<string, Cell> = {
    company_code: "ALPHA", payment_id: "A-PAY-1", invoice_no: "A-INV-1",
    paid_on: d("2026-05-20"), amount_bhd: 50, method: "cash", ...over,
  };
  return PAYMENT_COLS.map((c) => base[c]);
};

function run(
  data: { customers?: Cell[][]; invoices?: Cell[][]; payments?: Cell[][] },
  existing: ExistingData = NONE,
): ValidationResult {
  const sheets: RawSheets = {
    customers: rows(CUSTOMER_COLS, data.customers ?? [goodCustomer()]),
    invoices: rows(INVOICE_COLS, data.invoices ?? []),
    payments: rows(PAYMENT_COLS, data.payments ?? []),
  };
  return validateWorkbook({
    sheets,
    existing,
    companyCodes: new Set(["ALPHA", "BETA"]),
    today: "2026-12-17",
  });
}
const reasonOf = (r: ValidationResult, sheet: string) =>
  r.rejected.find((x) => x.sheet === sheet)?.reason ?? "";

describe("customers", () => {
  it("accepts a good row", () => {
    const r = run({});
    expect(r.customers).toHaveLength(1);
    expect(r.customers[0].cleanNote).toBeNull();
  });
  it("rejects an unknown company with no company attached", () => {
    const r = run({ customers: [goodCustomer({ company_code: "GAMMA" })] });
    expect(r.rejected[0].companyCode).toBeNull();
    expect(r.rejected[0].reason).toContain('Company "GAMMA" does not exist');
  });
  it("rejects a bad phone and a blank name", () => {
    expect(reasonOf(run({ customers: [goodCustomer({ phone: "12345" })] }), "customers")).toContain("not a valid Bahrain number");
    expect(reasonOf(run({ customers: [goodCustomer({ customer_name: "  " })] }), "customers")).toContain("name is blank");
  });
  it("rejects an exact duplicate ID in the file", () => {
    const r = run({ customers: [goodCustomer(), goodCustomer()] });
    expect(r.customers).toHaveLength(1);
    expect(reasonOf(r, "customers")).toContain("Duplicate customer ID A-C001: it is already on row 2");
  });
  it("cleans spacing and case in codes and names, and keeps the name's own case", () => {
    const r = run({
      customers: [goodCustomer({ company_code: " alpha ", customer_id: "a-c001", customer_name: "  ACME W.L.L. ", phone: "+97335798914" })],
    });
    expect(r.customers[0].data.customer_name).toBe("ACME W.L.L.");
    expect(r.customers[0].data.phone).toBe("+973 35798914");
    expect(r.customers[0].cleanNote).toContain("removed extra spaces around customer_name");
  });
  it("rejects the same person under a new ID, in the file and in the database", () => {
    const sameInFile = run({
      customers: [goodCustomer(), goodCustomer({ customer_id: "A-C002", customer_name: " ACME w.l.l. " })],
    });
    expect(reasonOf(sameInFile, "customers")).toContain("same customer as A-C001");

    const inDb = run(
      { customers: [goodCustomer({ customer_id: "A-C002" })] },
      { ...NONE, people: new Map([["ALPHA|acme w.l.l.|+973 35798914", "A-C001"]]) },
    );
    expect(reasonOf(inDb, "customers")).toContain("same customer as A-C001 (imported earlier)");
  });
  it("rejects a customer already imported earlier", () => {
    const r = run({}, { ...NONE, customers: new Set(["ALPHA|A-C001"]) });
    expect(reasonOf(r, "customers")).toContain("already imported earlier");
  });
  it("rejects a future created date", () => {
    expect(reasonOf(run({ customers: [goodCustomer({ created_on: d("2027-01-01") })] }), "customers")).toContain("in the future");
  });
});

describe("invoices", () => {
  const withInvoice = (over: Partial<Record<string, Cell>>, extra: Cell[][] = []) =>
    run({ invoices: [goodInvoice(over), ...extra] });

  it("accepts a good invoice", () => {
    expect(withInvoice({}).invoices).toHaveLength(1);
  });
  it("rejects wrong VAT, wrong total, wrong currency", () => {
    expect(reasonOf(withInvoice({ vat_bhd: 5, total_bhd: 105 }), "invoices")).toContain("not 10%");
    expect(reasonOf(withInvoice({ total_bhd: 120 }), "invoices")).toContain("not the amount plus VAT");
    expect(reasonOf(withInvoice({ currency: "USD" }), "invoices")).toContain("Currency is USD");
  });
  it("accepts VAT that sits on a half-fil rounding tie", () => {
    // 0.5 fil of VAT is not possible, so a tie is rounded either way.
    expect(withInvoice({ amount_ex_vat_bhd: 999.875, vat_bhd: 99.987, total_bhd: 1099.862 }).invoices).toHaveLength(1);
    expect(withInvoice({ amount_ex_vat_bhd: 999.875, vat_bhd: 99.988, total_bhd: 1099.863 }).invoices).toHaveLength(1);
  });
  it("rejects text dates, due before invoice, and future dates", () => {
    expect(reasonOf(withInvoice({ invoice_date: "31/02/2026" }), "invoices")).toContain("not a real date");
    expect(reasonOf(withInvoice({ due_date: d("2026-04-01") }), "invoices")).toContain("before the invoice date");
    expect(reasonOf(withInvoice({ invoice_date: d("2027-03-01"), due_date: d("2027-03-31") }), "invoices")).toContain("in the future");
  });
  it("allows a due date in the future", () => {
    expect(withInvoice({ invoice_date: d("2026-12-10"), due_date: d("2027-01-09") }).invoices).toHaveLength(1);
  });
  it("rejects negative amounts and more than 3 decimals", () => {
    expect(reasonOf(withInvoice({ amount_ex_vat_bhd: -50, vat_bhd: -5, total_bhd: -55 }), "invoices")).toContain("must be above zero");
    expect(reasonOf(withInvoice({ amount_ex_vat_bhd: 100.1234, vat_bhd: 10.0123, total_bhd: 110.1357 }), "invoices")).toContain("more than 3 decimal places");
  });
  it("cleans text amounts with comma thousands, and rejects ambiguous text", () => {
    const ok = withInvoice({ amount_ex_vat_bhd: "1,200.500", vat_bhd: "120.050", total_bhd: "1,320.550" });
    expect(ok.invoices[0].data.amount_ex_vat_fils).toBe(1200500);
    expect(ok.invoices[0].cleanNote).toContain('was text ("1,200.500")');
    expect(reasonOf(withInvoice({ amount_ex_vat_bhd: "1.200,500" }), "invoices")).toContain("is not a number");
  });
  it("rejects a missing customer, another company's customer, and a rejected customer", () => {
    expect(reasonOf(withInvoice({ customer_id: "A-C099" }), "invoices")).toContain("Customer A-C099 was not found among ALPHA's customers");
    const other = run({ customers: [goodCustomer(), goodCustomer({ company_code: "BETA", customer_id: "B-C001", customer_name: "Beta Co", phone: "+973 33081157" })], invoices: [goodInvoice({ customer_id: "B-C001" })] });
    expect(reasonOf(other, "invoices")).toContain("B-C001 was not found among ALPHA's customers");
    // The reason must not reveal that the ID exists in the other company.
    expect(reasonOf(other, "invoices")).not.toContain("BETA");
    const rejected = run({ customers: [goodCustomer({ phone: "1" })], invoices: [goodInvoice()] });
    expect(reasonOf(rejected, "invoices")).toContain("was rejected (customers row 2)");
  });
  it("rejects a duplicate invoice number", () => {
    const r = withInvoice({}, [goodInvoice()]);
    expect(r.invoices).toHaveLength(1);
    expect(reasonOf(r, "invoices")).toContain("Duplicate invoice number A-INV-1");
  });
});

describe("payments", () => {
  const withPayments = (payments: Cell[][]) =>
    run({ invoices: [goodInvoice()], payments });

  it("accepts a good payment and lowercases the method", () => {
    const r = withPayments([goodPayment({ method: " Cash " })]);
    expect(r.payments[0].data.method).toBe("cash");
    expect(r.payments[0].cleanNote).not.toBeNull();
  });
  it("rejects zero amount and a method that is not allowed", () => {
    expect(reasonOf(withPayments([goodPayment({ amount_bhd: 0 })]), "payments")).toContain("must be above zero");
    expect(reasonOf(withPayments([goodPayment({ method: "crypto" })]), "payments")).toContain('"crypto" is not allowed');
  });
  it("rejects a payment before the invoice date", () => {
    expect(reasonOf(withPayments([goodPayment({ paid_on: d("2026-05-01") })]), "payments")).toContain("before the invoice date");
  });
  it("rejects a missing invoice and another company's invoice", () => {
    expect(reasonOf(withPayments([goodPayment({ invoice_no: "A-INV-9999" })]), "payments")).toContain("was not found among ALPHA's invoices");
    const cross = reasonOf(withPayments([goodPayment({ company_code: "BETA" })]), "payments");
    expect(cross).toContain("was not found among BETA's invoices");
    expect(cross).not.toContain("ALPHA");
  });
  it("rejects a duplicate payment ID once, without a second overpayment reason", () => {
    const r = withPayments([goodPayment({ amount_bhd: 60 }), goodPayment({ amount_bhd: 60 })]);
    expect(r.payments).toHaveLength(1);
    expect(reasonOf(r, "payments")).toContain("Duplicate payment ID");
    expect(reasonOf(r, "payments")).not.toContain("more than the invoice total");
  });
  it("rejects the payment that would overpay the invoice, counting earlier ones", () => {
    const r = withPayments([
      goodPayment({ payment_id: "A-PAY-1", amount_bhd: 100 }),
      goodPayment({ payment_id: "A-PAY-2", amount_bhd: 15 }),
    ]);
    expect(r.payments).toHaveLength(1);
    expect(reasonOf(r, "payments")).toContain("to 115.000, more than the invoice total 110.000");
  });
  it("counts payments already in the database when checking overpayment", () => {
    const r = run(
      { invoices: [goodInvoice({ invoice_no: "A-INV-2" })], payments: [goodPayment({ invoice_no: "A-INV-2", amount_bhd: 20 })] },
      { ...NONE, paidFils: new Map([["ALPHA|A-INV-2", 100000]]) },
    );
    expect(reasonOf(r, "payments")).toContain("more than the invoice total");
  });
});

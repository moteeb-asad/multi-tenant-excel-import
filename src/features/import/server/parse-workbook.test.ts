import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { SHEET_COLUMNS } from "../constants";
import { parseWorkbook } from "./parse-workbook";

async function build(
  sheets: Record<string, (string | number | Date | null | { formula: string; result: number })[][]>,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  for (const [name, data] of Object.entries(sheets)) {
    const sheet = workbook.addWorksheet(name);
    for (const row of data) sheet.addRow(row);
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

const headers = {
  customers: [...SHEET_COLUMNS.customers],
  invoices: [...SHEET_COLUMNS.invoices],
  payments: [...SHEET_COLUMNS.payments],
};

describe("parseWorkbook", () => {
  it("rejects bytes that are not a zip file", async () => {
    await expect(parseWorkbook(Buffer.from("hello there"))).rejects.toMatchObject({
      code: "unreadable_file",
    });
  });

  it("rejects a damaged zip file", async () => {
    await expect(
      parseWorkbook(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("junk")])),
    ).rejects.toMatchObject({ code: "unreadable_file" });
  });

  it("names the sheet that is missing", async () => {
    const bytes = await build({ customers: [headers.customers, ["ALPHA", "A-C1", "x", "y", null]] });
    await expect(parseWorkbook(bytes)).rejects.toMatchObject({
      code: "missing_sheet",
      message: expect.stringContaining('no "invoices" sheet'),
    });
  });

  it("names the columns that are missing", async () => {
    const bytes = await build({
      customers: [["company_code", "customer_id"]],
      invoices: [headers.invoices],
      payments: [headers.payments],
    });
    await expect(parseWorkbook(bytes)).rejects.toMatchObject({
      code: "missing_columns",
      message: expect.stringContaining("customer_name, phone, created_on"),
    });
  });

  it("rejects a workbook with no data rows", async () => {
    const bytes = await build({
      customers: [headers.customers],
      invoices: [headers.invoices],
      payments: [headers.payments],
    });
    await expect(parseWorkbook(bytes)).rejects.toMatchObject({ code: "no_rows" });
  });

  it("matches columns by name in any order, keeps values untouched and skips blank rows", async () => {
    const bytes = await build({
      Customers: [
        ["extra", "PHONE", "customer_name", "Company_Code", "customer_id", "created_on"],
        ["x", "12345", "  Spaced  ", "alpha ", "a-c1", new Date("2026-01-05")],
        [],
        [null, "  ", null, null, null, null],
        ["x", "999", "Two", "BETA", "B-C1", new Date("2026-01-06")],
      ],
      invoices: [headers.invoices],
      payments: [headers.payments],
    });
    const { customers } = await parseWorkbook(bytes);
    expect(customers.map((row) => row.rowNumber)).toEqual([2, 5]);
    expect(customers[0].cells).toMatchObject({
      company_code: "alpha ",
      customer_id: "a-c1",
      customer_name: "  Spaced  ",
      phone: "12345",
    });
  });

  it("reads a formula cell as its value", async () => {
    const bytes = await build({
      customers: [headers.customers, ["ALPHA", "A-C1", "n", "p", null]],
      invoices: [headers.invoices],
      payments: [
        headers.payments,
        ["ALPHA", "A-PAY-1", "A-INV-1", null, { formula: "10*5", result: 50 }, "cash"],
      ],
    });
    const { payments } = await parseWorkbook(bytes);
    expect(payments[0].cells.amount_bhd).toBe(50);
  });
});

import type { SheetName } from "@/shared/types/sheet";
import { PAYMENT_METHODS } from "../constants";
import {
  cleanNote,
  formatFils,
  newCheck,
  readDate,
  readMoney,
  readPhone,
  readText,
  rejectionReason,
  type RowCheck,
} from "./clean";
import type { RawRow, RawSheets } from "./parse-workbook";

export type CustomerData = {
  customer_id: string;
  customer_name: string;
  phone: string;
  created_on: string;
};
export type InvoiceData = {
  invoice_no: string;
  customer_id: string;
  invoice_date: string;
  due_date: string;
  amount_ex_vat_fils: number;
  vat_fils: number;
  total_fils: number;
  currency: "BHD";
};
export type PaymentData = {
  payment_id: string;
  invoice_no: string;
  paid_on: string;
  amount_fils: number;
  method: string;
};

export type Accepted<T> = {
  rowNumber: number;
  companyCode: string;
  data: T;
  cleanNote: string | null;
};
export type Rejected = {
  sheet: SheetName;
  rowNumber: number;
  // Null when the row did not name a company that exists (for example GAMMA).
  companyCode: string | null;
  reason: string;
};
export type ValidationResult = {
  customers: Accepted<CustomerData>[];
  invoices: Accepted<InvoiceData>[];
  payments: Accepted<PaymentData>[];
  rejected: Rejected[];
};

// Rows already in the database from earlier imports. Keys are "COMPANY|id".
export type ExistingData = {
  customers: ReadonlySet<string>;
  // "COMPANY|name|phone" -> customer ID, to spot the same person under a new ID.
  people: ReadonlyMap<string, string>;
  invoices: ReadonlyMap<string, { totalFils: number; date: string }>;
  payments: ReadonlySet<string>;
  paidFils: ReadonlyMap<string, number>;
};

export type ValidateInput = {
  sheets: RawSheets;
  existing: ExistingData;
  companyCodes: ReadonlySet<string>;
  today: string; // YYYY-MM-DD
};

const key = (company: string, id: string) => `${company}|${id}`;

export function validateWorkbook(input: ValidateInput): ValidationResult {
  const { sheets, existing, companyCodes, today } = input;
  const result: ValidationResult = {
    customers: [],
    invoices: [],
    payments: [],
    rejected: [],
  };

  // Everything accepted so far, so later sheets can check against it.
  const customerKeys = new Set(existing.customers);
  const invoiceInfo = new Map(existing.invoices);
  const paid = new Map(existing.paidFils);
  const seen = {
    customers: new Map<string, number>(),
    invoices: new Map<string, number>(),
    payments: new Map<string, number>(),
    people: new Map<string, { id: string; row: number }>(),
  };
  // Rows that were rejected, so a later row can say "that customer was rejected".
  const rejectedKeys = {
    customers: new Map<string, number>(),
    invoices: new Map<string, number>(),
  };

  function reject(
    sheet: SheetName,
    row: RawRow,
    companyCode: string | null,
    check: RowCheck,
  ) {
    result.rejected.push({
      sheet,
      rowNumber: row.rowNumber,
      companyCode,
      reason: rejectionReason(check),
    });
  }

  function readCompany(check: RowCheck, row: RawRow): string | null {
    const raw = row.cells.company_code;
    const code = readText(check, raw, "company_code", "upper");
    if (!companyCodes.has(code)) {
      const shown = typeof raw === "string" ? raw.trim() : "";
      const known = [...companyCodes].sort().join(" and ");
      check.errors.push(
        shown === ""
          ? `Company is missing. Only ${known} are accepted.`
          : `Company "${shown}" does not exist. Only ${known} are accepted.`,
      );
      return null;
    }
    return code;
  }

  // ---- customers ----
  for (const row of sheets.customers) {
    const check = newCheck();
    const company = readCompany(check, row);
    const id = readText(check, row.cells.customer_id, "customer_id", "upper");
    if (id === "") check.errors.push("Customer ID is missing.");
    const name = readText(check, row.cells.customer_name, "customer_name");
    if (name === "") check.errors.push("Customer name is blank.");
    const phone = readPhone(check, row.cells.phone);
    const createdOn = readDate(check, row.cells.created_on, "Created on", today);

    if (company && id) {
      const k = key(company, id);
      if (seen.customers.has(k)) {
        check.errors.push(
          `Duplicate customer ID ${id}: it is already on row ${seen.customers.get(k)} of this file.`,
        );
      } else if (existing.customers.has(k)) {
        check.errors.push(`Customer ${id} was already imported earlier.`);
      }
    }

    // The same company, name and phone under a different ID is the same
    // customer entered twice. Only checked once the row is otherwise valid.
    let person: string | null = null;
    if (check.errors.length === 0 && company && phone) {
      person = `${company}|${name.toLowerCase()}|${phone}`;
      const earlier = seen.people.get(person);
      const stored = existing.people.get(person);
      if (earlier) {
        check.errors.push(
          `Looks like the same customer as ${earlier.id} (row ${earlier.row}): same name and phone under a different ID.`,
        );
      } else if (stored && stored !== id) {
        check.errors.push(
          `Looks like the same customer as ${stored} (imported earlier): same name and phone under a different ID.`,
        );
      }
    }

    if (check.errors.length > 0 || !company || !phone || !createdOn) {
      reject("customers", row, company, check);
      if (company && id) rejectedKeys.customers.set(key(company, id), row.rowNumber);
      continue;
    }
    seen.customers.set(key(company, id), row.rowNumber);
    if (person) seen.people.set(person, { id, row: row.rowNumber });
    customerKeys.add(key(company, id));
    result.customers.push({
      rowNumber: row.rowNumber,
      companyCode: company,
      data: { customer_id: id, customer_name: name, phone, created_on: createdOn },
      cleanNote: cleanNote(check),
    });
  }

  // ---- invoices ----
  for (const row of sheets.invoices) {
    const check = newCheck();
    const company = readCompany(check, row);
    const invoiceNo = readText(check, row.cells.invoice_no, "invoice_no", "upper");
    if (invoiceNo === "") check.errors.push("Invoice number is missing.");
    const customerId = readText(check, row.cells.customer_id, "customer_id", "upper");
    if (customerId === "") check.errors.push("Customer ID is missing.");

    const invoiceDate = readDate(check, row.cells.invoice_date, "Invoice date", today);
    const dueDate = readDate(check, row.cells.due_date, "Due date", today, {
      allowFuture: true,
    });
    if (invoiceDate && dueDate && dueDate < invoiceDate) {
      check.errors.push(`Due date ${dueDate} is before the invoice date ${invoiceDate}.`);
    }

    const currency = readText(check, row.cells.currency, "currency", "upper");
    if (currency !== "BHD") {
      check.errors.push(
        currency === ""
          ? "Currency is missing. Only BHD is accepted."
          : `Currency is ${currency}. Only BHD is accepted.`,
      );
    }

    const exVat = readMoney(check, row.cells.amount_ex_vat_bhd, "Amount before VAT");
    const vat = readMoney(check, row.cells.vat_bhd, "VAT");
    const total = readMoney(check, row.cells.total_bhd, "Total");
    if (exVat !== null && exVat <= 0) {
      check.errors.push(`Amount before VAT ${formatFils(exVat)} must be above zero.`);
    }
    if (vat !== null && vat <= 0) {
      check.errors.push(`VAT ${formatFils(vat)} must be above zero.`);
    }
    if (exVat !== null && vat !== null && exVat > 0 && vat > 0) {
      // 10% VAT, allowing half a fil of rounding either way.
      if (Math.abs(vat * 10 - exVat) > 5) {
        check.errors.push(
          `VAT ${formatFils(vat)} is not 10% of the amount ${formatFils(exVat)} (10% is ${formatFils(Math.round(exVat / 10))}).`,
        );
      }
      if (total !== null && total !== exVat + vat) {
        check.errors.push(
          `Total ${formatFils(total)} is not the amount plus VAT (${formatFils(exVat + vat)}).`,
        );
      }
    }

    if (company && customerId) {
      const k = key(company, customerId);
      if (!customerKeys.has(k)) {
        // One message for "missing" and "belongs to the other company", so a
        // reason shown to one company never reveals the other company's data.
        if (rejectedKeys.customers.has(k)) {
          check.errors.push(
            `Customer ${customerId} was rejected (customers row ${rejectedKeys.customers.get(k)}), so this invoice has no customer to link to.`,
          );
        } else {
          check.errors.push(
            `Customer ${customerId} was not found among ${company}'s customers. An invoice can only use its own company's customers.`,
          );
        }
      }
    }
    if (company && invoiceNo) {
      const k = key(company, invoiceNo);
      if (seen.invoices.has(k)) {
        check.errors.push(
          `Duplicate invoice number ${invoiceNo}: it is already on row ${seen.invoices.get(k)} of this file.`,
        );
      } else if (existing.invoices.has(k)) {
        check.errors.push(`Invoice ${invoiceNo} was already imported earlier.`);
      }
    }

    if (
      check.errors.length > 0 ||
      !company ||
      !invoiceDate ||
      !dueDate ||
      exVat === null ||
      vat === null ||
      total === null
    ) {
      reject("invoices", row, company, check);
      if (company && invoiceNo) rejectedKeys.invoices.set(key(company, invoiceNo), row.rowNumber);
      continue;
    }
    seen.invoices.set(key(company, invoiceNo), row.rowNumber);
    invoiceInfo.set(key(company, invoiceNo), { totalFils: total, date: invoiceDate });
    result.invoices.push({
      rowNumber: row.rowNumber,
      companyCode: company,
      data: {
        invoice_no: invoiceNo,
        customer_id: customerId,
        invoice_date: invoiceDate,
        due_date: dueDate,
        amount_ex_vat_fils: exVat,
        vat_fils: vat,
        total_fils: total,
        currency: "BHD",
      },
      cleanNote: cleanNote(check),
    });
  }

  // ---- payments ----
  const allowedMethods: readonly string[] = PAYMENT_METHODS;
  for (const row of sheets.payments) {
    const check = newCheck();
    const company = readCompany(check, row);
    const paymentId = readText(check, row.cells.payment_id, "payment_id", "upper");
    if (paymentId === "") check.errors.push("Payment ID is missing.");
    const invoiceNo = readText(check, row.cells.invoice_no, "invoice_no", "upper");
    if (invoiceNo === "") check.errors.push("Invoice number is missing.");

    const method = readText(check, row.cells.method, "method", "lower");
    if (!allowedMethods.includes(method)) {
      check.errors.push(
        method === ""
          ? "Payment method is missing."
          : `Payment method "${method}" is not allowed. Use cash, card, bank transfer or benefit pay.`,
      );
    }
    const paidOn = readDate(check, row.cells.paid_on, "Payment date", today);
    const amount = readMoney(check, row.cells.amount_bhd, "Payment amount");
    if (amount !== null && amount <= 0) {
      check.errors.push(`Payment amount ${formatFils(amount)} must be above zero.`);
    }

    let invoiceKey: string | null = null;
    let duplicateId = false;
    if (company && paymentId) {
      const k = key(company, paymentId);
      if (seen.payments.has(k)) {
        duplicateId = true;
        check.errors.push(
          `Duplicate payment ID ${paymentId}: it is already on row ${seen.payments.get(k)} of this file.`,
        );
      } else if (existing.payments.has(k)) {
        check.errors.push(`Payment ${paymentId} was already imported earlier.`);
      }
    }
    if (company && invoiceNo) {
      const k = key(company, invoiceNo);
      const invoice = invoiceInfo.get(k);
      if (!invoice) {
        if (rejectedKeys.invoices.has(k)) {
          check.errors.push(
            `Invoice ${invoiceNo} was rejected (invoices row ${rejectedKeys.invoices.get(k)}), so this payment has no invoice to link to.`,
          );
        } else {
          check.errors.push(
            `Invoice ${invoiceNo} was not found among ${company}'s invoices. A payment can only pay its own company's invoices.`,
          );
        }
      } else {
        invoiceKey = k;
        if (paidOn && paidOn < invoice.date) {
          check.errors.push(
            `Payment date ${paidOn} is before the invoice date ${invoice.date}.`,
          );
        }
        // A duplicate row is rejected for being a duplicate; its amount is not
        // checked again, or it would be reported twice.
        if (amount !== null && amount > 0 && !duplicateId) {
          const after = (paid.get(k) ?? 0) + amount;
          if (after > invoice.totalFils) {
            check.errors.push(
              `This would bring the total paid on ${invoiceNo} to ${formatFils(after)}, more than the invoice total ${formatFils(invoice.totalFils)}.`,
            );
          }
        }
      }
    }

    if (
      check.errors.length > 0 ||
      !company ||
      !paidOn ||
      amount === null ||
      !invoiceKey
    ) {
      reject("payments", row, company, check);
      continue;
    }
    seen.payments.set(key(company, paymentId), row.rowNumber);
    paid.set(invoiceKey, (paid.get(invoiceKey) ?? 0) + amount);
    result.payments.push({
      rowNumber: row.rowNumber,
      companyCode: company,
      data: {
        payment_id: paymentId,
        invoice_no: invoiceNo,
        paid_on: paidOn,
        amount_fils: amount,
        method,
      },
      cleanNote: cleanNote(check),
    });
  }

  return result;
}

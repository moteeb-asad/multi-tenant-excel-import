import type { Cell } from "./parse-workbook";

// What happened to one row while it was read. `notes` are safe fixes that were
// made (the row can still be accepted). `errors` are reasons to reject it.
export type RowCheck = { notes: string[]; errors: string[] };

export const newCheck = (): RowCheck => ({ notes: [], errors: [] });

function asText(cell: Cell): string {
  if (cell === null) return "";
  if (cell instanceof Date) return cell.toISOString();
  return String(cell);
}

// Text cleaning. Both fixes only change spacing or letter case, never the
// meaning, and only on fields where case and spacing carry no meaning:
// codes and ids ("alpha " -> "ALPHA") and the payment method.
export function readText(
  check: RowCheck,
  cell: Cell,
  label: string,
  mode: "keep-case" | "upper" | "lower" = "keep-case",
): string {
  const raw = asText(cell);
  let value = raw.trim();
  if (value !== raw) check.notes.push(`removed extra spaces around ${label}`);
  if (mode === "upper" && value !== value.toUpperCase()) {
    value = value.toUpperCase();
    check.notes.push(`changed ${label} to upper case`);
  }
  if (mode === "lower" && value !== value.toLowerCase()) {
    value = value.toLowerCase();
    check.notes.push(`changed ${label} to lower case`);
  }
  return value;
}

// Bahrain mobile and landline numbers are +973 and 8 digits. Only the spacing
// is fixed, so "+97335798914" becomes "+973 35798914". Anything that is not
// that shape is rejected, never guessed.
export function readPhone(check: RowCheck, cell: Cell): string | null {
  const raw = asText(cell);
  const match = /^\+973[ -]?(\d{4})[ -]?(\d{4})$/.exec(raw.trim());
  if (!match) {
    check.errors.push(
      `Phone "${raw.trim()}" is not a valid Bahrain number. Expected +973 followed by 8 digits.`,
    );
    return null;
  }
  const phone = `+973 ${match[1]}${match[2]}`;
  if (phone !== raw) check.notes.push("fixed the spacing in the phone number");
  return phone;
}

export function formatFils(fils: number): string {
  const sign = fils < 0 ? "-" : "";
  const abs = Math.abs(fils);
  return `${sign}${Math.trunc(abs / 1000)}.${String(abs % 1000).padStart(3, "0")}`;
}

// Money is read into whole fils (1 BHD = 1000 fils), never into a float.
// Only two shapes are accepted: a number cell, or text that is clearly a number
// ("1200.500", or "1,200.500" with comma thousands separators). Text with a
// different layout, such as "1.200,500", is rejected because it is ambiguous.
export function readMoney(check: RowCheck, cell: Cell, label: string): number | null {
  if (cell === null || (typeof cell === "string" && cell.trim() === "")) {
    check.errors.push(`${label} is missing.`);
    return null;
  }

  if (typeof cell === "number") {
    const fils = Math.round(cell * 1000);
    if (!Number.isFinite(cell) || Math.abs(cell * 1000 - fils) > 1e-6) {
      check.errors.push(
        `${label} ${cell} has more than 3 decimal places (BHD allows 3).`,
      );
      return null;
    }
    return fils;
  }

  if (typeof cell === "string") {
    const text = cell.trim();
    const match = /^(-?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?$/.exec(text);
    if (!match) {
      check.errors.push(`${label} "${text}" is not a number.`);
      return null;
    }
    const decimals = match[3] ?? "";
    if (decimals.length > 3) {
      check.errors.push(
        `${label} ${text} has more than 3 decimal places (BHD allows 3).`,
      );
      return null;
    }
    const magnitude =
      Number(match[2].replaceAll(",", "")) * 1000 + Number(decimals.padEnd(3, "0"));
    const fils = match[1] === "-" ? -magnitude : magnitude;
    check.notes.push(`${label} was text ("${text}"), read as ${formatFils(fils)}`);
    return fils;
  }

  check.errors.push(`${label} is not a number.`);
  return null;
}

// Dates must be real date cells. Text such as "31/02/2026" is rejected: the
// day and month order is a guess, and this one is not even a real day.
export function readDate(
  check: RowCheck,
  cell: Cell,
  label: string,
  today: string,
  options: { allowFuture?: boolean } = {},
): string | null {
  if (cell === null || (typeof cell === "string" && cell.trim() === "")) {
    check.errors.push(`${label} is missing.`);
    return null;
  }
  if (!(cell instanceof Date)) {
    check.errors.push(
      `${label} "${asText(cell).trim()}" is not a real date. It must be a real calendar date.`,
    );
    return null;
  }
  const iso = cell.toISOString().slice(0, 10);
  if (!options.allowFuture && iso > today) {
    check.errors.push(`${label} ${iso} is in the future.`);
    return null;
  }
  return iso;
}

export function cleanNote(check: RowCheck): string | null {
  if (check.notes.length === 0) return null;
  const sentence = check.notes.join("; ");
  return `Cleaned on import: ${sentence}.`;
}

export function rejectionReason(check: RowCheck): string {
  return check.errors.join(" ");
}

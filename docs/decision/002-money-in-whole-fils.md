# 002. Money is stored in whole fils

## Context

Amounts are BHD with 3 decimals (1 BHD = 1000 fils). Floating point numbers
cannot hold 0.1 exactly, so sums and VAT checks drift. The workbook also has text
amounts (`"1,200.500"`) and one value with 4 decimals (`100.1234`).

## Decision

- Store money as `bigint` whole fils: `amount_ex_vat_fils`, `vat_fils`,
  `total_fils`, `amount_fils`.
- Convert at the edge of the import: text such as `"1,200.500"` becomes 1200500.
  A value with more than 3 decimals is rejected, never rounded.
- VAT is checked in the database as "within half a fil of 10%":
  `abs(vat_fils * 10 - amount_ex_vat_fils) <= 5`. Three real invoices in the
  workbook sit exactly on a tie that the source rounded downwards, so a strict
  round-half-up rule would have rejected good rows.
- The total must equal the amount plus VAT exactly.

## Alternatives considered

- **`numeric(14,3)`**: exact, but the requirements say whole fils, and integers
  are simpler to sum and compare.
- **Floats**: rejected, they are not exact.

## Consequences

- The UI divides by 1000 to show 3 decimals (`formatBhd` will take fils).
- Other currencies later can reuse the same shape with their own minor unit.

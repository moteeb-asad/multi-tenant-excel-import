import { formatBhd } from "@/shared/lib/format-bhd";
import { StatusBadge } from "@/shared/ui/status-badge";
import type { CleanRow, Column } from "../types";

type SheetGridProps = {
  columns: Column[];
  rows: CleanRow[];
};

function formatCell(column: Column, value: string | number | undefined) {
  if (value === undefined) return "";
  return column.format === "bhd" ? formatBhd(Number(value)) : String(value);
}

export function SheetGrid({ columns, rows }: SheetGridProps) {
  const showWhy = rows.some((row) => row.why);
  const cell = "border-b border-r border-line px-3";

  return (
    <div className="overflow-x-auto rounded-t-lg border border-line bg-surface">
      <table className="w-full min-w-[720px] border-collapse text-[13px]">
        <thead>
          <tr className="bg-subtle text-left text-muted">
            <th className="h-9 w-14 border-b border-r border-line px-3 text-right font-medium">
              Row
            </th>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`h-9 border-b border-r border-line px-3 font-medium ${column.align === "right" ? "text-right" : ""}`}
              >
                {column.key}
              </th>
            ))}
            <th
              className={`h-9 border-b border-line px-3 font-medium ${showWhy ? "border-r" : ""}`}
            >
              Status
            </th>
            {showWhy && (
              <th className="h-9 border-b border-line px-3 font-medium">Why</th>
            )}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child_td]:border-b-0">
          {rows.map((row) => (
            <tr key={row.row}>
              <td className="h-9 border-b border-r border-line bg-subtle px-3 text-right font-mono text-[12px] text-muted">
                {row.row}
              </td>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`${cell} ${column.mono ? "font-mono" : ""} ${column.align === "right" ? "text-right tabular-nums" : ""}`}
                >
                  {formatCell(column, row.values[column.key])}
                </td>
              ))}
              <td
                className={`border-b border-line px-3 ${showWhy ? "border-r" : ""}`}
              >
                <StatusBadge status={row.status} />
              </td>
              {showWhy && (
                <td className="border-b border-line px-3 py-2 text-muted">
                  {row.why}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

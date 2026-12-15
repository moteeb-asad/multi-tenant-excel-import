import type { RejectedRow } from "../types";

export function RejectedRowsView({ rows }: { rows: RejectedRow[] }) {
  return (
    <div
      role="tabpanel"
      className="overflow-x-auto rounded-lg border border-line bg-surface"
    >
      <table className="w-full min-w-[860px] border-collapse text-[13px]">
        <thead>
          <tr className="bg-subtle text-left text-muted">
            <th className="h-9 w-28 px-3 font-medium">Sheet</th>
            <th className="h-9 w-16 px-3 text-right font-medium">Row</th>
            <th className="h-9 px-3 font-medium">Reason</th>
            <th className="h-9 px-3 font-medium">Raw values</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((rejected) => (
            <tr
              key={`${rejected.sheet}-${rejected.row}`}
              className="border-t border-line align-top"
            >
              <td className="px-3 py-2.5">{rejected.sheet}</td>
              <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                {rejected.row}
              </td>
              <td className="px-3 py-2.5">{rejected.reason}</td>
              <td className="break-words px-3 py-2.5 font-mono text-[12px] text-muted">
                {rejected.rawValues}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

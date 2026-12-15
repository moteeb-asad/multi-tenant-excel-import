import type { ImportSummary } from "../types";

const columns = ["Received", "Loaded", "Cleaned and accepted", "Rejected"];

export function ResultSummary({ summary }: { summary: ImportSummary }) {
  const totals = summary.sheets.reduce(
    (sum, row) => ({
      received: sum.received + row.received,
      loaded: sum.loaded + row.loaded,
      cleaned: sum.cleaned + row.cleaned,
      rejected: sum.rejected + row.rejected,
    }),
    { received: 0, loaded: 0, cleaned: 0, rejected: 0 },
  );

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="bg-subtle text-muted">
            <th className="h-9 px-3 text-left font-medium">Sheet</th>
            {columns.map((column) => (
              <th key={column} className="h-9 px-3 text-right font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {summary.sheets.map((row) => (
            <tr key={row.sheet} className="border-t border-line">
              <td className="h-10 px-3 font-sans">{row.sheet}</td>
              <td className="px-3 text-right">{row.received}</td>
              <td className="px-3 text-right text-ok">{row.loaded}</td>
              <td className="px-3 text-right text-warn">{row.cleaned}</td>
              <td className="px-3 text-right text-bad">{row.rejected}</td>
            </tr>
          ))}
          <tr className="border-t border-line-strong bg-subtle font-medium">
            <td className="h-10 px-3 font-sans">Total</td>
            <td className="px-3 text-right">{totals.received}</td>
            <td className="px-3 text-right">{totals.loaded}</td>
            <td className="px-3 text-right">{totals.cleaned}</td>
            <td className="px-3 text-right">{totals.rejected}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

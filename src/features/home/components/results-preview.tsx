import { StatusBadge } from "@/shared/ui/status-badge";
import { PREVIEW_ROWS } from "../data/preview-rows";

export function ResultsPreview() {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="bg-subtle text-left text-muted">
            <th className="h-9 px-3 font-medium">Customer</th>
            <th className="h-9 px-3 font-medium">Result</th>
          </tr>
        </thead>
        <tbody>
          {PREVIEW_ROWS.map((row) => (
            <tr key={row.id} className="border-t border-line">
              <td className="px-3 py-2.5 align-top">
                <span className="font-mono text-[12px] text-muted">
                  {row.id}
                </span>
                <span className="ml-2">{row.name}</span>
                {row.reason && <p className="mt-1 text-muted">{row.reason}</p>}
              </td>
              <td className="px-3 py-2.5 align-top">
                <StatusBadge status={row.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

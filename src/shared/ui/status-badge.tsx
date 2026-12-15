export type RowStatus = "loaded" | "cleaned" | "rejected";

const styles: Record<RowStatus, string> = {
  loaded: "bg-ok-bg text-ok",
  cleaned: "bg-warn-bg text-warn",
  rejected: "bg-bad-bg text-bad",
};

const labels: Record<RowStatus, string> = {
  loaded: "Loaded",
  cleaned: "Cleaned",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: RowStatus }) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded px-2 text-[12px] font-medium ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

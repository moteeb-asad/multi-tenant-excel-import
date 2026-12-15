import type { RowStatus } from "@/shared/ui/status-badge";

export type PreviewRow = {
  id: string;
  name: string;
  status: RowStatus;
  reason?: string;
};

export const PREVIEW_ROWS: PreviewRow[] = [
  { id: "B-C019", name: "Reem Supplies W.L.L.", status: "loaded" },
  { id: "B-C020", name: "Faisal Trading W.L.L.", status: "loaded" },
  {
    id: "B-C021",
    name: "Noor Kitchen W.L.L.",
    status: "rejected",
    reason: "Phone 12345 is not a valid Bahrain number.",
  },
];

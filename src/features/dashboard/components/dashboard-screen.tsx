import { CleanRowsView } from "@/features/grid/components/clean-rows-view";
import type { CleanRow } from "@/features/grid/types";
import { RejectedRowsView } from "@/features/rejections/components/rejected-rows-view";
import type { RejectedRow } from "@/features/rejections/types";
import type { SheetName } from "@/shared/types/sheet";
import { ViewTabs } from "./view-tabs";

type DashboardScreenProps = {
  cleanRows: Record<SheetName, CleanRow[]>;
  rejectedRows: RejectedRow[];
};

export function DashboardScreen({
  cleanRows,
  rejectedRows,
}: DashboardScreenProps) {
  const cleanCount = Object.values(cleanRows).reduce(
    (sum, rows) => sum + rows.length,
    0,
  );

  return (
    <main className="mx-auto w-full max-w-[1120px] px-6 pb-24 pt-10">
      <h1 className="text-[26px] font-semibold tracking-[-0.015em]">
        Imported data
      </h1>
      <p className="mt-1.5 text-muted">
        Only your company&apos;s rows are shown here.
      </p>
      <ViewTabs
        cleanCount={cleanCount}
        rejectedCount={rejectedRows.length}
        clean={<CleanRowsView rows={cleanRows} />}
        rejected={<RejectedRowsView rows={rejectedRows} />}
      />
    </main>
  );
}

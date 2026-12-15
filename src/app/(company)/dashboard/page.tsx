import { DashboardScreen } from "@/features/dashboard/components/dashboard-screen";
import { SAMPLE_CLEAN_ROWS } from "@/features/grid/data/sample-clean-rows";
import { SAMPLE_REJECTED_ROWS } from "@/features/rejections/data/sample-rejected-rows";

export default function DashboardPage() {
  return (
    <DashboardScreen
      cleanRows={SAMPLE_CLEAN_ROWS}
      rejectedRows={SAMPLE_REJECTED_ROWS}
    />
  );
}

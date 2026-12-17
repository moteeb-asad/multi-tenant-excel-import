import { requireUser } from "@/features/auth/server/session";
import { DashboardScreen } from "@/features/dashboard/components/dashboard-screen";
import { SAMPLE_CLEAN_ROWS } from "@/features/grid/data/sample-clean-rows";
import { SAMPLE_REJECTED_ROWS } from "@/features/rejections/data/sample-rejected-rows";

// Opted out of instant-navigation validation: this route checks the session
// in the database on every request, so a logout or expiry takes effect at once.
// Caching the session in the browser would delay that (decision record 003).
export const instant = false;

export default async function DashboardPage() {
  // Checked here as well as in the layout: layouts do not re-run on every
  // navigation, so the page that holds the data checks for itself.
  await requireUser();

  return (
    <DashboardScreen
      cleanRows={SAMPLE_CLEAN_ROWS}
      rejectedRows={SAMPLE_REJECTED_ROWS}
    />
  );
}

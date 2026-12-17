import { requireUser } from "@/features/auth/server/session";
import { DashboardScreen } from "@/features/dashboard/components/dashboard-screen";
import { readCleanRows } from "@/features/grid/server/read-clean-rows";
import { readRejectedRows } from "@/features/rejections/server/read-rejected-rows";

// Opted out of instant-navigation validation: this route checks the session
// in the database on every request, so a logout or expiry takes effect at once.
// Caching the session in the browser would delay that (decision record 003).
export const instant = false;

export default async function DashboardPage() {
  // Checked here as well as in the layout: layouts do not re-run on every
  // navigation, so the page that holds the data checks for itself.
  const user = await requireUser();

  // Both reads run as the company's own database login (row-level security).
  const [cleanRows, rejectedRows] = await Promise.all([
    readCleanRows(user.dbLogin),
    readRejectedRows(user.dbLogin),
  ]);

  return (
    <DashboardScreen cleanRows={cleanRows} rejectedRows={rejectedRows} />
  );
}

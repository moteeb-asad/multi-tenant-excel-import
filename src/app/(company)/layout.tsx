import { Suspense } from "react";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { requireUser } from "@/features/auth/server/session";
import { CompanyHeader } from "@/features/dashboard/components/company-header";

// Opted out of instant-navigation validation: this route checks the session
// in the database on every request, so a logout or expiry takes effect at once.
// Caching the session in the browser would delay that (decision record 003).
export const instant = false;

// Shell for signed-in company pages. Reading the session is a request-time
// read, so it sits behind Suspense and the rest of the layout can prerender.
export default function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <CompanyShell>{children}</CompanyShell>
    </Suspense>
  );
}

async function CompanyShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <CompanyHeader
        company={{ name: user.companyName, code: user.companyCode }}
        actions={<LogoutButton />}
      />
      {children}
    </>
  );
}

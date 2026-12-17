import { Suspense } from "react";
import { LoginScreen } from "@/features/auth/components/login-screen";
import { getCurrentUser } from "@/features/auth/server/session";
import { redirect } from "next/navigation";
import { ROUTES } from "@/shared/lib/routes";

// Opted out of instant-navigation validation: this route checks the session
// in the database on every request, so a logout or expiry takes effect at once.
// Caching the session in the browser would delay that (decision record 003).
export const instant = false;

export default function LoginPage() {
  return (
    <>
      <Suspense fallback={null}>
        <SkipIfSignedIn />
      </Suspense>
      <LoginScreen />
    </>
  );
}

// Someone who is already signed in goes straight to their dashboard.
async function SkipIfSignedIn() {
  if (await getCurrentUser()) redirect(ROUTES.dashboard);
  return null;
}

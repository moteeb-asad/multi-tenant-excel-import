import Link from "next/link";
import { ROUTES } from "@/shared/lib/routes";
import { SiteHeader } from "@/shared/ui/site-header";
import { LoginForm } from "./login-form";

export function LoginScreen() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-start justify-center px-6 pb-24 pt-12">
        <div className="w-full max-w-[380px]">
          <h1 className="text-[26px] font-semibold tracking-[-0.015em]">
            Sign in
          </h1>
          <p className="mt-1.5 text-muted">
            Choose your company, then enter your details.
          </p>
          <LoginForm />
          <Link
            href={ROUTES.home}
            className="mt-5 inline-block text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Home
          </Link>
        </div>
      </main>
    </>
  );
}

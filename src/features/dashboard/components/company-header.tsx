import { ROUTES } from "@/shared/lib/routes";
import { AppBar } from "@/shared/ui/app-bar";
import { ButtonLink } from "@/shared/ui/button-link";
import type { CompanyInfo } from "../types";

export function CompanyHeader({ company }: { company: CompanyInfo }) {
  return (
    <AppBar
      left={
        <>
          <span className="font-semibold">{company.name}</span>
          <span className="rounded bg-subtle px-2 py-0.5 font-mono text-[12px] text-muted">
            {company.code}
          </span>
        </>
      }
      right={
        // Logout is not wired yet; it only returns to the home page.
        <ButtonLink href={ROUTES.home} variant="secondary" size="sm">
          Logout
        </ButtonLink>
      }
    />
  );
}

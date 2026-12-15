import { ROUTES } from "@/shared/lib/routes";
import { ButtonLink } from "@/shared/ui/button-link";

export function HomeHero() {
  return (
    <div className="min-w-0">
      <h1 className="min-w-0 text-[44px] font-semibold leading-[1.08] tracking-[-0.02em] [overflow-wrap:break-word]">
        Import once. Each company sees its own.
      </h1>
      <p className="mt-4 max-w-[420px] text-[16px] leading-relaxed text-muted">
        Upload the workbook, then sign in to review accepted and rejected rows.
      </p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href={ROUTES.login}>Login</ButtonLink>
        <ButtonLink href={ROUTES.import} variant="secondary">
          Import
        </ButtonLink>
      </div>
    </div>
  );
}

import { AppBar } from "@/shared/ui/app-bar";
import type { CompanyInfo } from "../types";

// `actions` is a slot, so this feature does not import from the auth feature.
export function CompanyHeader({
  company,
  actions,
}: {
  company: CompanyInfo;
  actions: React.ReactNode;
}) {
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
      right={actions}
    />
  );
}

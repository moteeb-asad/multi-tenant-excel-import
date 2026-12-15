import Link from "next/link";
import { ROUTES } from "@/shared/lib/routes";

export function SiteHeader() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-[1120px] items-center px-6">
      <Link
        href={ROUTES.home}
        className="font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        multi-tenant-excel-import
      </Link>
    </header>
  );
}

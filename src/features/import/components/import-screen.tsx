import Link from "next/link";
import { ROUTES } from "@/shared/lib/routes";
import { AppBar } from "@/shared/ui/app-bar";
import { UploadForm } from "./upload-form";

export function ImportScreen() {
  return (
    <>
      <AppBar
        left={
          <>
            <span className="font-semibold">multi-tenant-excel-import</span>
            <span className="rounded bg-subtle px-2 py-0.5 text-[12px] text-muted">
              Admin
            </span>
          </>
        }
        right={
          <Link
            href={ROUTES.home}
            className="text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Home
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-10">
        <h1 className="text-[26px] font-semibold tracking-[-0.015em]">
          Import workbook
        </h1>
        <p className="mt-1.5 text-muted">
          The file needs customers, invoices and payments sheets for ALPHA and
          BETA.
        </p>
        <UploadForm />
      </main>
    </>
  );
}

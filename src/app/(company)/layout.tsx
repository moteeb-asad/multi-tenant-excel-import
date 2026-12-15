import { CompanyHeader } from "@/features/dashboard/components/company-header";
import { SAMPLE_COMPANY } from "@/features/dashboard/data/sample-company";

// Shell for logged-in company pages.
export default function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <CompanyHeader company={SAMPLE_COMPANY} />
      {children}
    </>
  );
}

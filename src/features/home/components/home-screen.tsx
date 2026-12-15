import { SiteHeader } from "@/shared/ui/site-header";
import { HomeHero } from "./home-hero";
import { ResultsPreview } from "./results-preview";

export function HomeScreen() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1120px] flex-1 items-center gap-14 px-6 pb-24 md:grid-cols-2">
        <HomeHero />
        <ResultsPreview />
      </main>
    </>
  );
}

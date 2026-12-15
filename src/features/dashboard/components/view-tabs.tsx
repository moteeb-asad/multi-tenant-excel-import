"use client";

import { useState } from "react";

type View = "clean" | "rejected";

type ViewTabsProps = {
  cleanCount: number;
  rejectedCount: number;
  clean: React.ReactNode;
  rejected: React.ReactNode;
};

export function ViewTabs({
  cleanCount,
  rejectedCount,
  clean,
  rejected,
}: ViewTabsProps) {
  const [view, setView] = useState<View>("clean");

  const tabs: { id: View; label: string; count: number }[] = [
    { id: "clean", label: "Clean rows", count: cleanCount },
    { id: "rejected", label: "Rejected rows", count: rejectedCount },
  ];

  return (
    <>
      <div role="tablist" aria-label="Rows" className="mt-6 flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            onClick={() => setView(tab.id)}
            className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-md px-3 text-[13px] font-medium transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${view === tab.id ? "bg-ink text-surface" : "text-muted hover:bg-subtle"}`}
          >
            {tab.label}
            <span className="font-mono tabular-nums">{tab.count}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">{view === "clean" ? clean : rejected}</div>
    </>
  );
}

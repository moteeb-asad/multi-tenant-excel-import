import type { SheetName } from "@/shared/types/sheet";
import { SHEET_ORDER } from "../config/sheet-columns";

type SheetTabsProps = {
  active: SheetName;
  onChange: (sheet: SheetName) => void;
};

export function SheetTabs({ active, onChange }: SheetTabsProps) {
  return (
    <div role="tablist" aria-label="Sheets" className="flex">
      {SHEET_ORDER.map((sheet, index) => {
        const selected = sheet === active;
        return (
          <button
            key={sheet}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(sheet)}
            className={`inline-flex h-9 cursor-pointer items-center rounded-b-md border border-t-0 border-line px-4 text-[13px] font-medium transition-colors duration-100 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${index > 0 ? "border-l-0" : ""} ${selected ? "bg-surface text-ink" : "bg-subtle text-muted"}`}
          >
            {sheet}
          </button>
        );
      })}
    </div>
  );
}

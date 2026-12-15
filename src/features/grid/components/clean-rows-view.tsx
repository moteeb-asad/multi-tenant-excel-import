"use client";

import { useState } from "react";
import type { SheetName } from "@/shared/types/sheet";
import { SHEET_COLUMNS } from "../config/sheet-columns";
import type { CleanRow } from "../types";
import { SheetGrid } from "./sheet-grid";
import { SheetTabs } from "./sheet-tabs";

export function CleanRowsView({ rows }: { rows: Record<SheetName, CleanRow[]> }) {
  const [sheet, setSheet] = useState<SheetName>("customers");

  return (
    <div role="tabpanel">
      <SheetGrid columns={SHEET_COLUMNS[sheet]} rows={rows[sheet]} />
      <SheetTabs active={sheet} onChange={setSheet} />
    </div>
  );
}

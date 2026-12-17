"use client";

import { useState } from "react";
import { ROUTES } from "@/shared/lib/routes";
import { ButtonLink } from "@/shared/ui/button-link";
import { MAX_UPLOAD_BYTES } from "../constants";
import { formatFileSize } from "../lib/format-file-size";
import { ImportRequestError, runImport } from "../lib/run-import";
import type { ImportSummary } from "../types";
import { FileDropZone } from "./file-drop-zone";
import { ResultSummary } from "./result-summary";
import { SelectedFileBar } from "./selected-file-bar";

export function UploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [clearCommand, setClearCommand] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  function handleFileChosen(chosen: File) {
    setSummary(null);
    setClearCommand(null);
    if (!chosen.name.toLowerCase().endsWith(".xlsx")) {
      setFile(null);
      setMessage("Only .xlsx files are accepted.");
      return;
    }
    if (chosen.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      setMessage(
        `This file is ${formatFileSize(chosen.size)}. The limit is ${formatFileSize(MAX_UPLOAD_BYTES)}.`,
      );
      return;
    }
    setFile(chosen);
    setMessage(null);
  }

  async function handleImport() {
    if (importing) return;
    if (!file) {
      setMessage("Select a file first.");
      return;
    }
    setImporting(true);
    setMessage(null);
    setClearCommand(null);
    setSummary(null);
    try {
      setSummary(await runImport(file));
    } catch (error) {
      if (error instanceof ImportRequestError) {
        setMessage(error.message);
        setClearCommand(error.clearCommand ?? null);
      } else {
        setMessage("The import failed. Please try again.");
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <section className="mt-6">
        <FileDropZone disabled={importing} onFileChosen={handleFileChosen} />
        <SelectedFileBar
          file={file}
          importing={importing}
          message={message}
          clearCommand={clearCommand}
          onImport={handleImport}
        />
      </section>

      {summary && (
        <section className="mt-12" aria-live="polite">
          <h2 className="text-[18px] font-semibold">Result</h2>
          <p className="mt-1 text-muted">
            Raw copy kept exactly as received.
          </p>
          <ResultSummary summary={summary} />
          <div className="mt-5">
            <ButtonLink href={ROUTES.login} variant="secondary">
              Sign in to review
            </ButtonLink>
          </div>
        </section>
      )}
    </>
  );
}

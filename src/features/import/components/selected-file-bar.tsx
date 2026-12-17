import { Button } from "@/shared/ui/button";
import { formatFileSize } from "../lib/format-file-size";

type SelectedFileBarProps = {
  file: File | null;
  importing: boolean;
  message: string | null;
  // Shown under the message, for example the command that clears old data.
  clearCommand: string | null;
  onImport: () => void;
};

export function SelectedFileBar({
  file,
  importing,
  message,
  clearCommand,
  onImport,
}: SelectedFileBarProps) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-3">
        <div className="min-w-0">
          {file ? (
            <>
              <span className="block truncate font-mono text-[13px]">
                {file.name}
              </span>
              <span className="text-[13px] text-muted">
                {formatFileSize(file.size)}
              </span>
            </>
          ) : (
            <span className="text-muted">No file selected</span>
          )}
        </div>
        <Button
          type="button"
          onClick={onImport}
          disabled={importing}
          aria-disabled={importing || !file}
          className="shrink-0"
        >
          {importing ? "Importing…" : "Import"}
        </Button>
      </div>
      {message && (
        <div role="alert" className="mt-2 text-[13px]">
          <p className="text-bad">{message}</p>
          {clearCommand && (
            <>
              <p className="mt-2 text-muted">Run this in the project folder:</p>
              <code className="mt-1 block overflow-x-auto rounded-md border border-line bg-subtle px-3 py-2 font-mono text-[12px] text-ink">
                {clearCommand}
              </code>
            </>
          )}
        </div>
      )}
    </div>
  );
}

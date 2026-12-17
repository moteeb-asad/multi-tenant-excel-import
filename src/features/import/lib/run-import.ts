import type { ImportSummary } from "../types";

// An import the server refused or could not finish, with a message safe to show.
export class ImportRequestError extends Error {
  constructor(
    message: string,
    readonly clearCommand?: string,
  ) {
    super(message);
    this.name = "ImportRequestError";
  }
}

export async function runImport(file: File): Promise<ImportSummary> {
  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await fetch("/api/import", { method: "POST", body });
  } catch {
    throw new ImportRequestError(
      "Could not reach the server. Check the connection and try again.",
    );
  }

  const data = (await response.json().catch(() => null)) as {
    summary?: ImportSummary;
    error?: { message?: string; clearCommand?: string };
  } | null;

  if (!response.ok || !data?.summary) {
    throw new ImportRequestError(
      data?.error?.message ?? "The import failed. Please try again.",
      data?.error?.clearCommand,
    );
  }
  return data.summary;
}

import { SAMPLE_SUMMARY } from "../data/sample-summary";
import type { ImportSummary } from "../types";

// Temporary stand-in until the import API route exists: waits a moment, then
// returns sample numbers. It does not read the file. Replace the body with a
// request to the real import endpoint.
export async function runImport(file: File): Promise<ImportSummary> {
  void file;
  await new Promise((resolve) => setTimeout(resolve, 1200));
  return SAMPLE_SUMMARY;
}

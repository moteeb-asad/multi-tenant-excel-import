import { MAX_UPLOAD_BYTES } from "@/features/import/constants";
import { ImportError } from "@/features/import/server/errors";
import { importWorkbook } from "@/features/import/server/run-import";

function fail(error: ImportError) {
  return Response.json(
    { error: { code: error.code, message: error.message, ...error.details } },
    { status: error.status },
  );
}

const TOO_LARGE = new ImportError(
  "too_large",
  `This file is larger than the ${MAX_UPLOAD_BYTES / 1024 / 1024} MB limit.`,
  413,
);

export async function POST(request: Request) {
  // Refuse a big upload before reading it. The form adds a little overhead on
  // top of the file, so the header gets some room; the real size is checked below.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) return fail(TOO_LARGE);

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return fail(new ImportError("no_file", "No file was received. Choose an .xlsx file and try again.", 400));
  }
  if (!(file instanceof File)) {
    return fail(new ImportError("no_file", "No file was received. Choose an .xlsx file and try again.", 400));
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return fail(new ImportError("wrong_type", "Only .xlsx files are accepted.", 400));
  }
  if (file.size === 0) {
    return fail(new ImportError("empty_file", "This file is empty.", 400));
  }
  if (file.size > MAX_UPLOAD_BYTES) return fail(TOO_LARGE);

  try {
    const summary = await importWorkbook({
      name: file.name,
      bytes: Buffer.from(await file.arrayBuffer()),
    });
    return Response.json({ summary });
  } catch (error) {
    if (error instanceof ImportError) return fail(error);
    console.error("Import failed:", error);
    if ((error as { code?: string }).code === "ECONNREFUSED") {
      return Response.json(
        { error: { code: "database_down", message: "The database is not reachable. Start it with docker compose up and try again." } },
        { status: 503 },
      );
    }
    return Response.json(
      { error: { code: "server_error", message: "The import failed. Please try again." } },
      { status: 500 },
    );
  }
}

import type { ImagePage, PageItem } from "../../core/book";
import { err, ok, type Result } from "../../core/result";
import { convertToPng } from "./convert-image";
import { detectFormat } from "./detect-format";
import { jpegSize, pngSize } from "./image-size";
import { pdfToPages } from "./pdf-pages";

export const MAX_FILE_BYTES = 200 * 1024 * 1024;
export const ACCEPTED_TYPES = "image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf";

const newId = (): string => crypto.randomUUID();

function imagePage(bytes: Uint8Array, label: string, format: "png" | "jpg"): Result<ImagePage> {
  const size = format === "png" ? pngSize(bytes) : jpegSize(bytes);
  if (!size.ok) return err(`"${label}": ${size.error}`);
  return ok({ id: newId(), kind: "image", label, format, bytes, pixels: size.value });
}

/** Turns one user file into one or more pages, or explains why it can't. */
export async function readFileAsPages(file: File): Promise<Result<PageItem[]>> {
  if (file.size === 0) return err(`"${file.name}" is empty.`);
  if (file.size > MAX_FILE_BYTES) return err(`"${file.name}" is over 200 MB. Try a smaller file.`);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectFormat(bytes);

  switch (format) {
    case "png":
    case "jpg": {
      const page = imagePage(bytes, file.name, format);
      return page.ok ? ok([page.value]) : page;
    }
    case "webp": {
      const png = await convertToPng(bytes, "image/webp");
      if (!png.ok) return err(`"${file.name}": ${png.error}`);
      const page = imagePage(png.value, file.name, "png");
      return page.ok ? ok([page.value]) : page;
    }
    case "pdf":
      return pdfToPages(bytes, file.name, newId);
    case "unknown":
      return err(`"${file.name}" isn't a PNG, JPG, WebP or PDF file.`);
  }
}

export interface ImportSummary {
  readonly pages: PageItem[];
  readonly errors: string[];
}

/** Reads files in order. One bad file doesn't stop the others. */
export async function readFiles(files: readonly File[]): Promise<ImportSummary> {
  const pages: PageItem[] = [];
  const errors: string[] = [];
  for (const file of files) {
    const result = await readFileAsPages(file);
    if (result.ok) pages.push(...result.value);
    else errors.push(result.error);
  }
  return { pages, errors };
}

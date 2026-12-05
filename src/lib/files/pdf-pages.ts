import type { PDFDocument } from "@pdfme/pdf-lib";
import type { PdfPage } from "../../core/book";
import { err, ok, type Result } from "../../core/result";

/** Splits a PDF into one page item per page. The bytes are shared, not copied. */
export async function pdfToPages(
  bytes: Uint8Array,
  fileName: string,
  makeId: () => string,
): Promise<Result<PdfPage[]>> {
  let doc: PDFDocument;
  try {
    // Loaded on first use so the PDF library isn't part of the first page load.
    const { PDFDocument } = await import("@pdfme/pdf-lib");
    doc = await PDFDocument.load(bytes);
  } catch (cause) {
    const encrypted = String(cause).toLowerCase().includes("encrypt");
    return err(
      encrypted
        ? `"${fileName}" is password-protected. Save an unprotected copy and try again.`
        : `"${fileName}" couldn't be read as a PDF.`,
    );
  }

  const pages = doc.getPages();
  if (pages.length === 0) return err(`"${fileName}" has no pages.`);

  return ok(
    pages.map((page, pageIndex) => {
      const { width, height } = page.getSize();
      return {
        id: makeId(),
        kind: "pdf" as const,
        label: pages.length === 1 ? fileName : `${fileName}, page ${pageIndex + 1}`,
        bytes,
        pageIndex,
        sizePoints: { width, height },
      };
    }),
  );
}

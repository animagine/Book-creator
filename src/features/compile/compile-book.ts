import type { PDFDocument, PDFEmbeddedPage, PDFImage, PDFPage } from "@pdfme/pdf-lib";
import { printedSequence, type BookContent, type PageItem, type PdfPage } from "../../core/book";
import { pageLayout, placeContent, type Rect } from "../../core/geometry";
import type { PrintSpec } from "../../core/print-spec";
import { contentArea, type LayoutChoice } from "../../core/quality";
import { err, ok, type Result } from "../../core/result";

export interface CompileInput extends BookContent {
  readonly spec: PrintSpec;
  readonly layout: LayoutChoice;
  readonly title: string;
  readonly author: string;
}

type Drawable =
  | { kind: "image"; image: PDFImage; size: { width: number; height: number } }
  | { kind: "page"; page: PDFEmbeddedPage }
  | { kind: "nothing" };

/** Sets the boxes printers read: MediaBox (whole sheet), BleedBox and TrimBox (final cut). */
function applyBoxes(page: PDFPage, mediaBox: Rect, bleedBox: Rect, trimBox: Rect): void {
  page.setMediaBox(mediaBox.x, mediaBox.y, mediaBox.width, mediaBox.height);
  page.setBleedBox(bleedBox.x, bleedBox.y, bleedBox.width, bleedBox.height);
  page.setTrimBox(trimBox.x, trimBox.y, trimBox.width, trimBox.height);
}

/** Loads each source PDF once, even when many of its pages are used. Keyed by the shared bytes. */
function createSourceCache(PDFDocument: typeof import("@pdfme/pdf-lib").PDFDocument) {
  const sources = new Map<Uint8Array, Promise<PDFDocument>>();
  return (page: PdfPage): Promise<PDFDocument> => {
    const cached = sources.get(page.bytes);
    if (cached) return cached;
    const loading = PDFDocument.load(page.bytes);
    sources.set(page.bytes, loading);
    return loading;
  };
}

async function embed(doc: PDFDocument, page: PageItem, loadSource: (p: PdfPage) => Promise<PDFDocument>): Promise<Drawable> {
  if (page.kind === "image") {
    const image = page.format === "png" ? await doc.embedPng(page.bytes) : await doc.embedJpg(page.bytes);
    return { kind: "image", image, size: { width: image.width, height: image.height } };
  }
  const source = await loadSource(page);
  const sourcePage = source.getPage(page.pageIndex);
  // A page with no content stream is blank, and the PDF library can't embed it.
  if (!sourcePage.node.Contents()) return { kind: "nothing" };
  const embedded = await doc.embedPage(sourcePage);
  return { kind: "page", page: embedded };
}

function draw(target: PDFPage, drawable: Drawable, area: Rect, fit: LayoutChoice["fit"]): void {
  if (drawable.kind === "nothing") return;
  const size = drawable.kind === "image" ? drawable.size : { width: drawable.page.width, height: drawable.page.height };
  const placed = placeContent(size, area, fit);
  if (drawable.kind === "image") target.drawImage(drawable.image, placed);
  else target.drawPage(drawable.page, placed);
}

/**
 * Builds the print-ready PDF. Each printed page gets its own boxes because the outside
 * (bleed) edge switches sides between right- and left-hand pages.
 */
export async function compileBook(input: CompileInput): Promise<Result<Uint8Array>> {
  if (input.pages.length === 0) return err("Add at least one inside page before downloading.");

  // Loaded on first download so the PDF library isn't part of the first page load.
  const { PDFDocument } = await import("@pdfme/pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(input.title.trim() || "Untitled book");
  if (input.author.trim()) doc.setAuthor(input.author.trim());
  doc.setCreator("Book Creator");
  doc.setProducer("Book Creator");

  const sequence = printedSequence(input, input.layout.blankBacks);
  const loadSource = createSourceCache(PDFDocument);

  for (const [index, printed] of sequence.entries()) {
    const pageNumber = index + 1;
    const boxes = pageLayout(input.spec, pageNumber, sequence.length);
    const page = doc.addPage([boxes.mediaBox.width, boxes.mediaBox.height]);
    applyBoxes(page, boxes.mediaBox, boxes.bleedBox, boxes.trimBox);
    if (printed.kind === "blank") continue;

    try {
      const drawable = await embed(doc, printed.page, loadSource);
      draw(page, drawable, contentArea(input.spec, input.layout, pageNumber, sequence.length), input.layout.fit);
    } catch {
      return err(`"${printed.page.label}" couldn't be added to the PDF. Try re-saving it and adding it again.`);
    }
  }

  try {
    return ok(await doc.save());
  } catch {
    return err("Something went wrong while saving the PDF. Try removing the last PDF you added.");
  }
}

import type { PdfPage } from "../../core/book";
import type { Size } from "../../core/geometry";

type PdfJs = typeof import("pdfjs-dist");
type PdfDocument = Awaited<ReturnType<PdfJs["getDocument"]>["promise"]>;

let pdfjsPromise: Promise<PdfJs> | null = null;
const documents = new WeakMap<Uint8Array, Promise<PdfDocument>>();

/** Loads pdf.js (and its worker) the first time a PDF page needs drawing, never before. */
function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(
    ([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    },
  );
  return pdfjsPromise;
}

function openDocument(bytes: Uint8Array): Promise<PdfDocument> {
  const cached = documents.get(bytes);
  if (cached) return cached;
  // pdf.js hands the buffer to its worker and empties it, so give it a copy.
  const opening = loadPdfJs().then((pdfjs) => pdfjs.getDocument({ data: bytes.slice() }).promise);
  documents.set(bytes, opening);
  return opening;
}

/** Renders one PDF page to a canvas of exactly `size` pixels. */
export async function rasterizePdfPage(page: PdfPage, size: Size): Promise<HTMLCanvasElement> {
  const doc = await openDocument(page.bytes);
  const pdfPage = await doc.getPage(page.pageIndex + 1);
  const base = pdfPage.getViewport({ scale: 1 });
  const viewport = pdfPage.getViewport({ scale: Math.min(size.width / base.width, size.height / base.height) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await pdfPage.render({ canvas, viewport }).promise;
  pdfPage.cleanup();
  return canvas;
}

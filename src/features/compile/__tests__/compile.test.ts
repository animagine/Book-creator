import { PDFDocument } from "@pdfme/pdf-lib";
import { describe, expect, it } from "vitest";
import type { PageItem } from "../../../core/book";
import { specFromPreset } from "../../../core/print-spec";
import { compileBook } from "../compile-book";
import { pdfFileName } from "../download";

// A real 1x1 white PNG.
const PNG_1PX = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC"),
  (c) => c.charCodeAt(0),
);

const imagePage = (id: string): PageItem => ({
  id,
  label: `${id}.png`,
  kind: "image",
  format: "png",
  bytes: PNG_1PX,
  pixels: { width: 1, height: 1 },
});

async function pdfPages(count: number, { blank = false } = {}): Promise<PageItem[]> {
  const source = await PDFDocument.create();
  for (let i = 0; i < count; i++) {
    const page = source.addPage([612, 792]);
    if (!blank) page.drawCircle({ x: 306, y: 396, size: 100 });
  }
  const bytes = await source.save();
  return Array.from({ length: count }, (_, pageIndex) => ({
    id: `pdf-${pageIndex}`,
    label: `src.pdf, page ${pageIndex + 1}`,
    kind: "pdf" as const,
    bytes,
    pageIndex,
    sizePoints: { width: 612, height: 792 },
  }));
}

const inches = (points: number) => Math.round((points / 72) * 1000) / 1000;

describe("compileBook", () => {
  it("builds a KDP book with blank backs and correct boxes", async () => {
    const result = await compileBook({
      cover: null,
      backPage: null,
      pages: [imagePage("a"), ...(await pdfPages(2))],
      spec: specFromPreset("kdp"),
      layout: { fit: "fit", blankBacks: true },
      title: "Dragons",
      author: "Martin",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const doc = await PDFDocument.load(result.value);
    expect(doc.getPageCount()).toBe(6);
    expect(doc.getTitle()).toBe("Dragons");

    const [first, second] = doc.getPages();
    expect(inches(first!.getMediaBox().width)).toBe(8.625);
    expect(inches(first!.getMediaBox().height)).toBe(11.25);
    expect(first!.getTrimBox().x).toBe(0); // recto: bleed on the right
    expect(inches(second!.getTrimBox().x)).toBe(0.125); // verso: bleed on the left
  });

  it("handles a PDF page that has no content", async () => {
    const result = await compileBook({
      cover: null,
      backPage: null,
      pages: await pdfPages(1, { blank: true }),
      spec: specFromPreset("lulu"),
      layout: { fit: "fit", blankBacks: false },
      title: "",
      author: "",
    });
    expect(result.ok).toBe(true);
  });

  it("refuses an empty book", async () => {
    const result = await compileBook({
      cover: null,
      backPage: null,
      pages: [],
      spec: specFromPreset("home"),
      layout: { fit: "fit", blankBacks: false },
      title: "",
      author: "",
    });
    expect(result.ok).toBe(false);
  });

  it("reports a broken image by name", async () => {
    const broken: PageItem = { ...imagePage("bad"), bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) };
    const result = await compileBook({
      cover: null,
      backPage: null,
      pages: [broken],
      spec: specFromPreset("home"),
      layout: { fit: "fit", blankBacks: false },
      title: "",
      author: "",
    });
    expect(result).toEqual({ ok: false, error: expect.stringContaining("bad.png") });
  });
});

describe("compileBook with cover and back page", () => {
  it("puts the cover first and the back page last on an even page", async () => {
    const result = await compileBook({
      cover: imagePage("cover"),
      pages: [imagePage("a")],
      backPage: imagePage("back"),
      spec: specFromPreset("kdp"),
      layout: { fit: "fit", blankBacks: true },
      title: "",
      author: "",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const doc = await PDFDocument.load(result.value);
    expect(doc.getPageCount()).toBe(6);
  });
});

describe("pdfFileName", () => {
  it("slugifies the title", () => {
    expect(pdfFileName("My Dragons! Vol 2")).toBe("my-dragons-vol-2.pdf");
    expect(pdfFileName("  ")).toBe("book.pdf");
  });
});

import { PDFDocument } from "@pdfme/pdf-lib";
import { describe, expect, it } from "vitest";
import { detectFormat } from "../detect-format";
import { jpegSize, pngSize } from "../image-size";
import { pdfToPages } from "../pdf-pages";

// Smallest valid-looking headers: enough for format detection and size parsing.
const pngHeader = (width: number, height: number) => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
};

const jpegHeader = (width: number, height: number) =>
  new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, // APP0, 2 bytes payload
    0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, 0x03,
    0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);

describe("detectFormat", () => {
  it("recognises each supported type by its bytes", () => {
    expect(detectFormat(pngHeader(1, 1))).toBe("png");
    expect(detectFormat(jpegHeader(1, 1))).toBe("jpg");
    expect(detectFormat(new TextEncoder().encode("%PDF-1.7"))).toBe("pdf");
    expect(detectFormat(new TextEncoder().encode("RIFF\0\0\0\0WEBP"))).toBe("webp");
    expect(detectFormat(new TextEncoder().encode("hello"))).toBe("unknown");
  });
});

describe("image sizes", () => {
  it("reads PNG dimensions", () => {
    expect(pngSize(pngHeader(2550, 3300))).toEqual({ ok: true, value: { width: 2550, height: 3300 } });
  });

  it("reads JPEG dimensions past other segments", () => {
    expect(jpegSize(jpegHeader(2550, 3300))).toEqual({ ok: true, value: { width: 2550, height: 3300 } });
  });

  it("rejects a truncated PNG", () => {
    expect(pngSize(new Uint8Array(10)).ok).toBe(false);
  });
});

describe("pdfToPages", () => {
  it("makes one page item per PDF page", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([612, 792]);
    doc.addPage([612, 792]);
    const bytes = await doc.save();
    let n = 0;
    const result = await pdfToPages(bytes, "animals.pdf", () => `id-${n++}`);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.map((p) => p.label)).toEqual(["animals.pdf, page 1", "animals.pdf, page 2"]);
    expect(result.value[0]?.sizePoints).toEqual({ width: 612, height: 792 });
  });

  it("explains when the file isn't a PDF", async () => {
    const result = await pdfToPages(new TextEncoder().encode("nope"), "bad.pdf", () => "x");
    expect(result).toEqual({ ok: false, error: '"bad.pdf" couldn\'t be read as a PDF.' });
  });
});

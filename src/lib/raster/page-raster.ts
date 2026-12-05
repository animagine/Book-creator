import type { ImagePage, PageItem } from "../../core/book";
import { pageLayout, placeContent, type Rect, type Size } from "../../core/geometry";
import type { PrintSpec } from "../../core/print-spec";
import { contentArea, type LayoutChoice } from "../../core/quality";
import { rasterizePdfPage } from "./pdf-raster";

/** Converts a rectangle in PDF points (origin bottom-left) to canvas pixels relative to the trim box. */
export function toCanvasRect(rect: Rect, trim: Rect, scale: number): Rect {
  return {
    x: (rect.x - trim.x) * scale,
    y: (trim.y + trim.height - (rect.y + rect.height)) * scale,
    width: rect.width * scale,
    height: rect.height * scale,
  };
}

/** Decodes an image already shrunk to the size it will be drawn, so we never hold a full-res bitmap. */
async function decodeImage(page: ImagePage, size: Size): Promise<ImageBitmap> {
  const type = page.format === "png" ? "image/png" : "image/jpeg";
  return createImageBitmap(new Blob([page.bytes as BlobPart], { type }), {
    resizeWidth: Math.max(1, Math.round(size.width)),
    resizeHeight: Math.max(1, Math.round(size.height)),
    resizeQuality: "medium",
  });
}

export interface RasterRequest {
  readonly page: PageItem | null; // null = blank page
  readonly pageNumber: number;
  readonly totalPages: number;
  readonly spec: PrintSpec;
  readonly layout: LayoutChoice;
  readonly canvasSize: Size;
}

/**
 * Draws a page as it will look after trimming: white paper with the art placed exactly
 * where the PDF places it. Used for the 3D preview's textures.
 */
export async function rasterizePage(request: RasterRequest): Promise<HTMLCanvasElement> {
  const { page, pageNumber, totalPages, spec, layout, canvasSize } = request;
  const canvas = document.createElement("canvas");
  canvas.width = canvasSize.width;
  canvas.height = canvasSize.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D isn't available");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (!page) return canvas;

  const trim = pageLayout(spec, pageNumber, totalPages).trimBox;
  const scale = canvas.width / trim.width;
  const area = contentArea(spec, layout, pageNumber, totalPages);
  const contentSize = page.kind === "image" ? page.pixels : page.sizePoints;
  const target = toCanvasRect(placeContent(contentSize, area, layout.fit), trim, scale);

  if (page.kind === "image") {
    const bitmap = await decodeImage(page, target);
    context.drawImage(bitmap, target.x, target.y, target.width, target.height);
    bitmap.close();
  } else {
    const rendered = await rasterizePdfPage(page, target);
    context.drawImage(rendered, target.x, target.y, target.width, target.height);
    rendered.width = 0; // frees the temporary canvas memory right away
  }
  return canvas;
}

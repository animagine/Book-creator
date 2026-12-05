import { insideMarginFor } from "./presets";
import type { PrintSpec } from "./print-spec";
import { inchesToPoints, POINTS_PER_INCH } from "./units";

/** A rectangle in PDF points, origin at the bottom-left of the page. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface PageLayout {
  readonly isRecto: boolean;
  readonly mediaBox: Rect; // the full PDF page, bleed included
  readonly bleedBox: Rect;
  readonly trimBox: Rect; // the finished page after cutting
  readonly safeArea: Rect; // where art is guaranteed not to be cut or lost in the spine
}

interface Sides {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** Page 1 is a right-hand page, so odd pages are recto. */
export const isRectoPage = (pageNumber: number): boolean => pageNumber % 2 === 1;

/** Bleed per side in inches. The outside edge is right on recto pages, left on verso. */
export function bleedSides(spec: PrintSpec, isRecto: boolean): Sides {
  const { bleed, bleedEdges } = spec;
  const outside = bleedEdges.outside ? bleed : 0;
  const inside = bleedEdges.inside ? bleed : 0;
  return {
    top: bleedEdges.top ? bleed : 0,
    bottom: bleedEdges.bottom ? bleed : 0,
    right: isRecto ? outside : inside,
    left: isRecto ? inside : outside,
  };
}

/** Margins from the trim edge in inches. The inside margin depends on total page count. */
export function marginSides(spec: PrintSpec, isRecto: boolean, totalPages: number): Sides {
  const inside = Math.max(insideMarginFor(spec.gutterRules, totalPages), spec.safeMargin);
  const outside = spec.safeMargin;
  return {
    top: spec.safeMargin,
    bottom: spec.safeMargin,
    right: isRecto ? outside : inside,
    left: isRecto ? inside : outside,
  };
}

/** Full set of PDF boxes for one page, in points. */
export function pageLayout(spec: PrintSpec, pageNumber: number, totalPages: number): PageLayout {
  const isRecto = isRectoPage(pageNumber);
  const bleed = bleedSides(spec, isRecto);
  const margin = marginSides(spec, isRecto, totalPages);
  const pt = inchesToPoints;

  const mediaBox: Rect = {
    x: 0,
    y: 0,
    width: pt(spec.trimWidth + bleed.left + bleed.right),
    height: pt(spec.trimHeight + bleed.top + bleed.bottom),
  };
  const trimBox: Rect = {
    x: pt(bleed.left),
    y: pt(bleed.bottom),
    width: pt(spec.trimWidth),
    height: pt(spec.trimHeight),
  };
  const safeArea: Rect = {
    x: trimBox.x + pt(margin.left),
    y: trimBox.y + pt(margin.bottom),
    width: trimBox.width - pt(margin.left + margin.right),
    height: trimBox.height - pt(margin.top + margin.bottom),
  };
  return { isRecto, mediaBox, bleedBox: mediaBox, trimBox, safeArea };
}

export type FitMode = "fit" | "fill";

/**
 * Where to draw content of `content` size.
 * "fit": as large as possible inside `area` without cropping, centred.
 * "fill": cover `area` completely, centred; edges may be cropped.
 */
export function placeContent(content: Size, area: Rect, mode: FitMode): Rect {
  const scaleX = area.width / content.width;
  const scaleY = area.height / content.height;
  const scale = mode === "fit" ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
  const width = content.width * scale;
  const height = content.height * scale;
  return {
    x: area.x + (area.width - width) / 2,
    y: area.y + (area.height - height) / 2,
    width,
    height,
  };
}

/** Print resolution of a bitmap drawn at `placed` size. Uses the weaker axis. */
export function effectiveDpi(pixels: Size, placed: Size): number {
  const dpiX = pixels.width / (placed.width / POINTS_PER_INCH);
  const dpiY = pixels.height / (placed.height / POINTS_PER_INCH);
  return Math.min(dpiX, dpiY);
}

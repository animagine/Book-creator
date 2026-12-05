import type { PrintedPage } from "./book";
import type { Size } from "./geometry";

/**
 * A leaf is one sheet of paper: its front is a right-hand (odd) page and its back is the
 * left-hand (even) page you see after turning it.
 */
export interface Leaf {
  readonly front: PrintedPage | null;
  readonly back: PrintedPage | null;
  readonly frontNumber: number; // 1-based page number
  readonly backNumber: number;
}

export function leavesOf(sequence: readonly PrintedPage[]): Leaf[] {
  const leaves: Leaf[] = [];
  for (let i = 0; i < sequence.length; i += 2) {
    leaves.push({
      front: sequence[i] ?? null,
      back: sequence[i + 1] ?? null,
      frontNumber: i + 1,
      backNumber: i + 2,
    });
  }
  return leaves;
}

/** `turned` = how many leaves are flipped to the left. Kept within 0..leafCount. */
export const clampTurned = (turned: number, leafCount: number): number =>
  Math.min(Math.max(Math.round(turned), 0), leafCount);

/** Plain-language description of what's open, for the page indicator and screen readers. */
export function describeSpread(turned: number, leafCount: number, pageCount: number): string {
  if (leafCount === 0) return "No pages yet";
  if (turned === 0) return "Front cover";
  if (turned >= leafCount) return "Back of the book";
  const left = turned * 2;
  const right = Math.min(left + 1, pageCount);
  return right > left ? `Pages ${left}–${right} of ${pageCount}` : `Page ${left} of ${pageCount}`;
}

/**
 * Texture size for a page: as sharp as the screen needs and no more. GPU memory is
 * width × height × 4 bytes, so a 1024 px page is ~4 MB and a full 300 DPI page would be ~40 MB.
 */
export function textureSize(trim: Size, maxLongEdge: number): Size {
  const scale = maxLongEdge / Math.max(trim.width, trim.height);
  return { width: Math.round(trim.width * scale), height: Math.round(trim.height * scale) };
}

/** Long edge in pixels for page textures, from the viewport and pixel ratio. Capped for memory. */
export function textureLongEdge(viewportHeight: number, devicePixelRatio: number): number {
  const needed = viewportHeight * Math.min(devicePixelRatio, 2) * 0.8;
  const steps = [512, 1024, 1536];
  return steps.find((size) => size >= needed) ?? 1536;
}

/** Which leaves need real textures: the ones you can see now, plus one either side for the next turn. */
export function leavesToLoad(turned: number, leafCount: number, margin = 1): number[] {
  const first = Math.max(turned - 1 - margin, 0);
  const last = Math.min(turned + margin, leafCount - 1);
  const result: number[] = [];
  for (let i = first; i <= last; i++) result.push(i);
  return result;
}

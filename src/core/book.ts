import type { Size } from "./geometry";

/** One page the user added. Bytes stay in memory; nothing is uploaded. */
export type PageItem = ImagePage | PdfPage;

interface PageBase {
  readonly id: string;
  /** Shown to the user, e.g. "dragon.png" or "animals.pdf, page 3". */
  readonly label: string;
}

export interface ImagePage extends PageBase {
  readonly kind: "image";
  readonly format: "png" | "jpg";
  readonly bytes: Uint8Array;
  readonly pixels: Size;
}

export interface PdfPage extends PageBase {
  readonly kind: "pdf";
  readonly bytes: Uint8Array; // the whole source PDF, shared by its pages
  readonly pageIndex: number; // 0-based page within the source PDF
  readonly sizePoints: Size;
}

export type PrintedPage = { readonly kind: "content"; readonly page: PageItem } | { readonly kind: "blank" };

/** Moves the item at `from` to `to`. Out-of-range indexes return the list unchanged. */
export function movePage<T>(pages: readonly T[], from: number, to: number): readonly T[] {
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < pages.length;
  if (!inRange(from) || !inRange(to) || from === to) return pages;
  const next = [...pages];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return pages;
  next.splice(to, 0, moved);
  return next;
}

export function removePageById<T extends { id: string }>(pages: readonly T[], id: string): readonly T[] {
  return pages.filter((page) => page.id !== id);
}

/**
 * The order pages will be printed in. With blank backs, every design is followed by a
 * blank page so each design sits on its own right-hand page.
 */
export function printedSequence(pages: readonly PageItem[], blankBacks: boolean): readonly PrintedPage[] {
  return pages.flatMap((page): PrintedPage[] =>
    blankBacks ? [{ kind: "content", page }, { kind: "blank" }] : [{ kind: "content", page }],
  );
}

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

export type PageRole = "cover" | "inside" | "back";

export type PrintedPage =
  | { readonly kind: "content"; readonly role: PageRole; readonly page: PageItem }
  | { readonly kind: "blank" };

/** What the user has added, before blanks are inserted. */
export interface BookContent {
  readonly cover: PageItem | null;
  readonly pages: readonly PageItem[];
  readonly backPage: PageItem | null;
}

const BLANK: PrintedPage = { kind: "blank" };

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

const withBlankBack = (printed: PrintedPage, blankBacks: boolean): PrintedPage[] =>
  blankBacks ? [printed, BLANK] : [printed];

/**
 * The order pages will be printed in:
 * 1. The cover is page 1 (a right-hand page).
 * 2. Inside pages follow. With blank backs, every design (and the cover) is followed by a
 *    blank page so each design sits on its own right-hand page.
 * 3. The back page is always last and always on an even (left-hand) page, so it ends up on
 *    the outside of the last sheet. A blank is added before it when needed.
 */
export function printedSequence(book: BookContent, blankBacks: boolean): readonly PrintedPage[] {
  const front = book.cover ? withBlankBack({ kind: "content", role: "cover", page: book.cover }, blankBacks) : [];
  const inside = book.pages.flatMap((page) => withBlankBack({ kind: "content", role: "inside", page }, blankBacks));
  const sequence = [...front, ...inside];
  if (!book.backPage) return sequence;

  const backLandsOnOddPage = (sequence.length + 1) % 2 === 1;
  if (backLandsOnOddPage) sequence.push(BLANK);
  sequence.push({ kind: "content", role: "back", page: book.backPage });
  return sequence;
}

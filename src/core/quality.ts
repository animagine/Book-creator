import { printedSequence, type BookContent } from "./book";
import { effectiveDpi, pageLayout, placeContent, type FitMode } from "./geometry";
import type { PrintSpec } from "./print-spec";

export const MIN_PRINT_DPI = 300;

export interface LayoutChoice {
  readonly fit: FitMode;
  readonly blankBacks: boolean;
}

/** The area a page's content is placed into: the safe area to fit, the bleed box to fill. */
export function contentArea(spec: PrintSpec, layout: LayoutChoice, pageNumber: number, totalPages: number) {
  const boxes = pageLayout(spec, pageNumber, totalPages);
  return layout.fit === "fit" ? boxes.safeArea : boxes.bleedBox;
}

/** Print DPI for every image page (cover and back included), keyed by page id. PDF pages are skipped. */
export function imageDpiByPage(
  book: BookContent,
  spec: PrintSpec,
  layout: LayoutChoice,
): ReadonlyMap<string, number> {
  const sequence = printedSequence(book, layout.blankBacks);
  const result = new Map<string, number>();
  sequence.forEach((printed, index) => {
    if (printed.kind !== "content" || printed.page.kind !== "image") return;
    const area = contentArea(spec, layout, index + 1, sequence.length);
    const placed = placeContent(printed.page.pixels, area, layout.fit);
    result.set(printed.page.id, Math.round(effectiveDpi(printed.page.pixels, placed)));
  });
  return result;
}

export interface BookCheck {
  readonly level: "error" | "warning";
  readonly message: string;
}

/** Problems worth showing before download. Errors block the download, warnings don't. */
export function checkBook(
  book: BookContent,
  spec: PrintSpec,
  layout: LayoutChoice,
  limits: { minPages?: number; maxPages?: number },
): BookCheck[] {
  if (book.pages.length === 0) return [{ level: "error", message: "Add at least one inside page." }];

  const checks: BookCheck[] = [];
  const total = printedSequence(book, layout.blankBacks).length;
  if (limits.minPages !== undefined && total < limits.minPages) {
    checks.push({
      level: "warning",
      message: `This platform needs at least ${limits.minPages} pages. Your book has ${total}.`,
    });
  }
  if (limits.maxPages !== undefined && total > limits.maxPages) {
    checks.push({
      level: "error",
      message: `This platform allows at most ${limits.maxPages} pages. Your book has ${total}.`,
    });
  }
  if (!book.cover) {
    checks.push({ level: "warning", message: "No cover page. Your book will start with the first inside page." });
  }
  const lowRes = [...imageDpiByPage(book, spec, layout).values()].filter((dpi) => dpi < MIN_PRINT_DPI);
  if (lowRes.length > 0) {
    checks.push({
      level: "warning",
      message: `${lowRes.length} image${lowRes.length === 1 ? "" : "s"} will print below ${MIN_PRINT_DPI} DPI and may look blurry.`,
    });
  }
  return checks;
}

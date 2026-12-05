import { describe, expect, it } from "vitest";
import { movePage, printedSequence, removePageById, type PageItem } from "../book";

const page = (id: string): PageItem => ({
  id,
  label: id,
  kind: "image",
  format: "png",
  bytes: new Uint8Array(),
  pixels: { width: 1, height: 1 },
});

describe("movePage", () => {
  it("moves an item down", () => {
    expect(movePage(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
  });

  it("ignores out-of-range moves", () => {
    const list = ["a", "b"];
    expect(movePage(list, 0, 5)).toBe(list);
  });
});

describe("removePageById", () => {
  it("removes only the matching page", () => {
    expect(removePageById([page("a"), page("b")], "a").map((p) => p.id)).toEqual(["b"]);
  });
});

const book = (pages: PageItem[], cover: PageItem | null = null, backPage: PageItem | null = null) => ({
  cover,
  pages,
  backPage,
});

const describeSequence = (sequence: ReturnType<typeof printedSequence>) =>
  sequence.map((p) => (p.kind === "blank" ? "blank" : `${p.role}:${p.page.id}`));

describe("printedSequence", () => {
  it("adds a blank after every design when blank backs are on", () => {
    const kinds = printedSequence(book([page("a"), page("b")]), true).map((p) => p.kind);
    expect(kinds).toEqual(["content", "blank", "content", "blank"]);
  });

  it("keeps designs back to back when blank backs are off", () => {
    expect(printedSequence(book([page("a"), page("b")]), false)).toHaveLength(2);
  });

  it("puts the cover first, with a blank behind it", () => {
    expect(describeSequence(printedSequence(book([page("a")], page("c")), true))).toEqual([
      "cover:c",
      "blank",
      "inside:a",
      "blank",
    ]);
  });

  it("puts the back page last on an even page, adding a blank only when needed", () => {
    // cover, blank, a, blank = 4 pages, so the back page needs a blank to land on page 6.
    expect(describeSequence(printedSequence(book([page("a")], page("c"), page("z")), true))).toEqual([
      "cover:c",
      "blank",
      "inside:a",
      "blank",
      "blank",
      "back:z",
    ]);
    // a, b = 2 pages without blank backs, so a blank fills page 3 and the back is page 4.
    expect(describeSequence(printedSequence(book([page("a"), page("b")], null, page("z")), false))).toEqual([
      "inside:a",
      "inside:b",
      "blank",
      "back:z",
    ]);
    // a = 1 page, so the back page lands on page 2 directly.
    expect(describeSequence(printedSequence(book([page("a")], null, page("z")), false))).toEqual([
      "inside:a",
      "back:z",
    ]);
  });
});

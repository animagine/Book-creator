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

describe("printedSequence", () => {
  it("adds a blank after every design when blank backs are on", () => {
    const kinds = printedSequence([page("a"), page("b")], true).map((p) => p.kind);
    expect(kinds).toEqual(["content", "blank", "content", "blank"]);
  });

  it("keeps designs back to back when blank backs are off", () => {
    expect(printedSequence([page("a"), page("b")], false)).toHaveLength(2);
  });
});

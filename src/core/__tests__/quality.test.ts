import { describe, expect, it } from "vitest";
import type { PageItem } from "../book";
import { specFromPreset } from "../print-spec";
import { checkBook, imageDpiByPage } from "../quality";

const image = (id: string, width: number, height: number): PageItem => ({
  id,
  label: id,
  kind: "image",
  format: "png",
  bytes: new Uint8Array(),
  pixels: { width, height },
});

const layout = { fit: "fill" as const, blankBacks: true };

describe("imageDpiByPage", () => {
  it("flags a small image as low resolution", () => {
    const dpi = imageDpiByPage([image("small", 850, 1100)], specFromPreset("home"), layout);
    expect(dpi.get("small")).toBe(100);
  });
});

describe("checkBook", () => {
  it("blocks an empty book", () => {
    expect(checkBook([], specFromPreset("kdp"), layout, {})[0]?.level).toBe("error");
  });

  it("warns when a KDP book is under 24 pages", () => {
    const checks = checkBook([image("a", 5000, 5000)], specFromPreset("kdp"), layout, { minPages: 24 });
    expect(checks.map((c) => c.message)).toContain("This platform needs at least 24 pages. Your book has 2.");
  });
});

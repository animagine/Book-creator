import { describe, expect, it } from "vitest";
import type { PrintedPage } from "../book";
import { clampTurned, describeSpread, leavesOf, leavesToLoad, textureLongEdge, textureSize } from "../spreads";

const blank: PrintedPage = { kind: "blank" };

describe("leavesOf", () => {
  it("pairs pages front and back, leaving the last back empty on odd counts", () => {
    const leaves = leavesOf([blank, blank, blank]);
    expect(leaves).toHaveLength(2);
    expect(leaves[1]).toMatchObject({ frontNumber: 3, back: null });
  });
});

describe("describeSpread", () => {
  it("names the cover, inside spreads and the back", () => {
    expect(describeSpread(0, 4, 8)).toBe("Front cover");
    expect(describeSpread(1, 4, 8)).toBe("Pages 2–3 of 8");
    expect(describeSpread(4, 4, 8)).toBe("Back of the book");
  });
});

describe("clampTurned", () => {
  it("stays in range", () => {
    expect(clampTurned(-2, 3)).toBe(0);
    expect(clampTurned(7, 3)).toBe(3);
  });
});

describe("textures", () => {
  it("keeps the page aspect ratio", () => {
    expect(textureSize({ width: 8.5, height: 11 }, 1024)).toEqual({ width: 791, height: 1024 });
  });

  it("picks a smaller texture on small screens and caps it", () => {
    expect(textureLongEdge(600, 1)).toBe(512);
    expect(textureLongEdge(800, 2)).toBe(1536);
    expect(textureLongEdge(2000, 3)).toBe(1536);
  });

  it("only loads leaves near the open spread", () => {
    expect(leavesToLoad(0, 10)).toEqual([0, 1]);
    expect(leavesToLoad(5, 10)).toEqual([3, 4, 5, 6]);
    expect(leavesToLoad(10, 10)).toEqual([8, 9]);
  });
});

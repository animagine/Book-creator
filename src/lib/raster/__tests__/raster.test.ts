import { describe, expect, it } from "vitest";
import { toCanvasRect } from "../page-raster";

describe("toCanvasRect", () => {
  it("flips the y axis and offsets by the trim box", () => {
    const trim = { x: 9, y: 9, width: 612, height: 792 };
    // A rect hugging the top-left corner of the trim box in PDF space...
    const rect = { x: 9, y: 9 + 792 - 100, width: 50, height: 100 };
    // ...is at the top-left of the canvas.
    expect(toCanvasRect(rect, trim, 2)).toEqual({ x: 0, y: 0, width: 100, height: 200 });
  });
});

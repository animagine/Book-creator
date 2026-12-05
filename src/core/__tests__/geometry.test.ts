import { describe, expect, it } from "vitest";
import { effectiveDpi, pageLayout, placeContent } from "../geometry";
import { specFromPreset, validateSpec } from "../print-spec";
import { insideMarginFor, PRESETS } from "../presets";

const inches = (points: number) => points / 72;

describe("pageLayout", () => {
  it("KDP 8.5x11 adds 0.125 in width and 0.25 in height", () => {
    const layout = pageLayout(specFromPreset("kdp"), 1, 24);
    expect(inches(layout.mediaBox.width)).toBeCloseTo(8.625);
    expect(inches(layout.mediaBox.height)).toBeCloseTo(11.25);
  });

  it("KDP puts bleed on the right of odd pages and the left of even pages", () => {
    const spec = specFromPreset("kdp");
    expect(pageLayout(spec, 1, 24).trimBox.x).toBe(0);
    expect(inches(pageLayout(spec, 2, 24).trimBox.x)).toBeCloseTo(0.125);
  });

  it("Lulu adds bleed on all sides", () => {
    const spec = { ...specFromPreset("lulu"), trimWidth: 6, trimHeight: 9 };
    const layout = pageLayout(spec, 1, 10);
    expect(inches(layout.mediaBox.width)).toBeCloseTo(6.25);
    expect(inches(layout.mediaBox.height)).toBeCloseTo(9.25);
  });

  it("home printing has no bleed", () => {
    const layout = pageLayout(specFromPreset("home"), 1, 1);
    expect(layout.mediaBox).toEqual(layout.trimBox);
  });

  it("uses a wider inside margin for thicker KDP books", () => {
    const spec = specFromPreset("kdp");
    const thin = pageLayout(spec, 1, 100).safeArea;
    const thick = pageLayout(spec, 1, 200).safeArea;
    expect(thick.width).toBeLessThan(thin.width);
  });
});

describe("insideMarginFor", () => {
  it("matches KDP's table", () => {
    const rules = PRESETS.kdp.gutterRules;
    expect(insideMarginFor(rules, 24)).toBe(0.375);
    expect(insideMarginFor(rules, 151)).toBe(0.5);
    expect(insideMarginFor(rules, 828)).toBe(0.875);
    expect(insideMarginFor(rules, 5000)).toBe(0.875);
  });
});

describe("placeContent", () => {
  const area = { x: 10, y: 10, width: 100, height: 200 };

  it("fit keeps the whole image inside and centres it", () => {
    const placed = placeContent({ width: 50, height: 50 }, area, "fit");
    expect(placed).toEqual({ x: 10, y: 60, width: 100, height: 100 });
  });

  it("fill covers the whole area", () => {
    const placed = placeContent({ width: 50, height: 50 }, area, "fill");
    expect(placed.width).toBe(200);
    expect(placed.height).toBe(200);
  });
});

describe("effectiveDpi", () => {
  it("is 300 for 2550 px over 8.5 in", () => {
    expect(effectiveDpi({ width: 2550, height: 3300 }, { width: 8.5 * 72, height: 11 * 72 })).toBeCloseTo(300);
  });
});

describe("validateSpec", () => {
  it("rejects a tiny page", () => {
    const result = validateSpec({ ...specFromPreset("custom"), trimWidth: 1 });
    expect(result.ok).toBe(false);
  });

  it("rejects negative bleed", () => {
    expect(validateSpec({ ...specFromPreset("custom"), bleed: -1 }).ok).toBe(false);
  });

  it("accepts every preset", () => {
    for (const id of ["kdp", "ingramspark", "lulu", "home", "custom"] as const) {
      expect(validateSpec(specFromPreset(id)).ok).toBe(true);
    }
  });
});

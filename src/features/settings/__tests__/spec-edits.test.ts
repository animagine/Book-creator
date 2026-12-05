import { describe, expect, it } from "vitest";
import { specFromPreset } from "../../../core/print-spec";
import { changeBleed, changeTrim, describePageSize } from "../spec-edits";

describe("spec edits", () => {
  it("describes the KDP page size with bleed", () => {
    expect(describePageSize(specFromPreset("kdp"))).toBe("8.625 × 11.25 in");
  });

  it("describes Lulu bleed on all sides", () => {
    expect(describePageSize(specFromPreset("lulu"))).toBe("8.75 × 11.25 in");
  });

  it("rejects an invalid custom size", () => {
    expect(changeTrim(specFromPreset("custom"), 0, 11).ok).toBe(false);
  });

  it("zero bleed turns off every edge", () => {
    const result = changeBleed(specFromPreset("custom"), 0, "all");
    expect(result.ok && result.value.bleedEdges.top).toBe(false);
  });
});

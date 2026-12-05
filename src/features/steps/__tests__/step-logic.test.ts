import { describe, expect, it } from "vitest";
import { initialState } from "../../../app/store";
import { clampStep, nextLabel, type StepDefinition } from "../step-logic";

const steps: StepDefinition[] = [
  { id: "cover", title: "Cover", optional: true, isComplete: (s) => s.cover !== null },
  { id: "inside", title: "Inside", optional: false, isComplete: (s) => s.pages.length > 0 },
  { id: "download", title: "Download", optional: false, isComplete: () => false },
];

describe("nextLabel", () => {
  it("offers Skip on an empty optional step", () => {
    expect(nextLabel(steps, 0, initialState())).toBe("Skip");
  });

  it("says Next on a required step", () => {
    expect(nextLabel(steps, 1, initialState())).toBe("Next");
  });

  it("has no forward button on the last step", () => {
    expect(nextLabel(steps, 2, initialState())).toBeNull();
  });
});

describe("clampStep", () => {
  it("keeps the index in range", () => {
    expect(clampStep(-1, 3)).toBe(0);
    expect(clampStep(9, 3)).toBe(2);
  });
});

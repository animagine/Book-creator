import { describe, expect, it } from "vitest";
import { bookOffset, leafLift, leafPose, leafProgress } from "../turn-animation";

describe("leafProgress", () => {
  const motion = { from: 0, to: 1, startedAt: 1000 };

  it("eases from start to end", () => {
    expect(leafProgress(motion, 1000, 600)).toBe(0);
    expect(leafProgress(motion, 1300, 600)).toBeCloseTo(0.5);
    expect(leafProgress(motion, 5000, 600)).toBe(1);
  });

  it("jumps straight to the end when motion is reduced", () => {
    expect(leafProgress(motion, 1000, 0)).toBe(1);
  });
});

describe("leafPose", () => {
  it("is flat at both ends and curled mid-turn", () => {
    expect(leafPose(0).curl).toBeCloseTo(0);
    expect(leafPose(1).angle).toBeCloseTo(Math.PI);
    expect(Math.abs(leafPose(0.5).curl)).toBeGreaterThan(0.5);
  });
});

describe("leafLift", () => {
  it("puts leaf 0 on top of the right stack and at the bottom of the left", () => {
    expect(leafLift(0, 3, 0, 1)).toBeGreaterThan(leafLift(1, 3, 0, 1));
    expect(leafLift(0, 3, 1, 1)).toBeLessThan(leafLift(1, 3, 1, 1));
  });
});

describe("bookOffset", () => {
  it("centres closed and open books", () => {
    expect(bookOffset(0, 4, 2)).toBe(-1);
    expect(bookOffset(2, 4, 2)).toBe(0);
    expect(bookOffset(4, 4, 2)).toBe(1);
  });
});

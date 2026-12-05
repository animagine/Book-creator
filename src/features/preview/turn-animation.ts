/** Pure animation helpers for page turns. No three.js here, so they're easy to test. */

export const TURN_DURATION_MS = 650;
export const MAX_CURL = 0.9; // radians of bend at mid-turn

export const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export interface LeafMotion {
  readonly from: number; // 0 = right, 1 = left
  readonly to: number;
  readonly startedAt: number;
}

/** Progress of a leaf (0 = lying right, 1 = lying left) at time `now`. */
export function leafProgress(motion: LeafMotion, now: number, durationMs: number): number {
  if (durationMs <= 0) return motion.to;
  const t = Math.min(Math.max((now - motion.startedAt) / durationMs, 0), 1);
  return motion.from + (motion.to - motion.from) * easeInOutCubic(t);
}

export const isFinished = (motion: LeafMotion, now: number, durationMs: number): boolean =>
  durationMs <= 0 || now - motion.startedAt >= durationMs;

/** Shader values for a leaf at `progress`. The free edge lags behind mid-turn, like paper. */
export function leafPose(progress: number): { angle: number; curl: number } {
  return { angle: progress * Math.PI, curl: -MAX_CURL * Math.sin(progress * Math.PI) };
}

/**
 * Small z offset so stacked pages don't flicker. Leaf 0 sits on top of the right stack
 * and at the bottom of the left stack.
 */
export function leafLift(index: number, leafCount: number, progress: number, gap: number): number {
  const onRight = (leafCount - index) * gap;
  const onLeft = (index + 1) * gap;
  return onRight + (onLeft - onRight) * progress;
}

/** Horizontal book offset so a closed book sits centred and an open one is centred on the spine. */
export function bookOffset(turned: number, leafCount: number, pageWidth: number): number {
  if (turned <= 0) return -pageWidth / 2;
  if (turned >= leafCount) return pageWidth / 2;
  return 0;
}

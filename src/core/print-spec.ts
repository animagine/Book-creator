import { PRESETS, type BleedEdges, type GutterRule, type PlatformId } from "./presets";
import { err, ok, type Result } from "./result";

/** Everything the layout needs to know about the physical book. Inches throughout. */
export interface PrintSpec {
  readonly platformId: PlatformId;
  readonly trimWidth: number;
  readonly trimHeight: number;
  readonly bleed: number;
  readonly bleedEdges: BleedEdges;
  readonly safeMargin: number;
  readonly gutterRules: readonly GutterRule[];
}

export const MIN_TRIM_INCHES = 2;
export const MAX_TRIM_INCHES = 24;
export const MAX_BLEED_INCHES = 0.5;

export function specFromPreset(platformId: PlatformId): PrintSpec {
  const preset = PRESETS[platformId];
  return {
    platformId,
    trimWidth: preset.defaultTrim.width,
    trimHeight: preset.defaultTrim.height,
    bleed: preset.bleed,
    bleedEdges: preset.bleedEdges,
    safeMargin: preset.safeMargin,
    gutterRules: preset.gutterRules,
  };
}

/** Checks a spec built from user input. Returns the spec unchanged when valid. */
export function validateSpec(spec: PrintSpec): Result<PrintSpec> {
  const sizes = [spec.trimWidth, spec.trimHeight];
  if (sizes.some((n) => !Number.isFinite(n))) return err("Width and height must be numbers.");
  if (sizes.some((n) => n < MIN_TRIM_INCHES || n > MAX_TRIM_INCHES)) {
    return err(`Width and height must be between ${MIN_TRIM_INCHES} and ${MAX_TRIM_INCHES} inches.`);
  }
  if (!Number.isFinite(spec.bleed) || spec.bleed < 0 || spec.bleed > MAX_BLEED_INCHES) {
    return err(`Bleed must be between 0 and ${MAX_BLEED_INCHES} inches.`);
  }
  if (!Number.isFinite(spec.safeMargin) || spec.safeMargin < 0) {
    return err("Safe margin can't be negative.");
  }
  const smallestSide = Math.min(spec.trimWidth, spec.trimHeight);
  if (spec.safeMargin * 2 >= smallestSide) return err("Safe margin is too big for this page size.");
  return ok(spec);
}

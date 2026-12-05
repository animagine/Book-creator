import type { BleedEdges } from "../../core/presets";
import { specFromPreset, validateSpec, type PrintSpec } from "../../core/print-spec";
import type { PlatformId } from "../../core/presets";
import type { Result } from "../../core/result";

/** Pure helpers that turn form input into a new PrintSpec. */

export type BleedEdgeMode = "outside" | "all" | "none";

export const BLEED_EDGE_MODES: Record<BleedEdgeMode, BleedEdges> = {
  outside: { top: true, bottom: true, outside: true, inside: false },
  all: { top: true, bottom: true, outside: true, inside: true },
  none: { top: false, bottom: false, outside: false, inside: false },
};

export function bleedEdgeMode(edges: BleedEdges): BleedEdgeMode {
  if (!edges.top && !edges.bottom && !edges.outside && !edges.inside) return "none";
  return edges.inside ? "all" : "outside";
}

/** Switching platform resets everything to that platform's defaults. */
export const changePlatform = (platformId: PlatformId): PrintSpec => specFromPreset(platformId);

export function changeTrim(spec: PrintSpec, width: number, height: number): Result<PrintSpec> {
  return validateSpec({ ...spec, trimWidth: width, trimHeight: height });
}

export function changeBleed(spec: PrintSpec, bleed: number, mode: BleedEdgeMode): Result<PrintSpec> {
  const edges = bleed === 0 ? BLEED_EDGE_MODES.none : BLEED_EDGE_MODES[mode];
  return validateSpec({ ...spec, bleed, bleedEdges: edges });
}

/** "8.625 × 11.25 in" style summary of the PDF page size including bleed (right-hand page). */
export function describePageSize(spec: PrintSpec): string {
  const edges = spec.bleedEdges;
  const extraWidth = (edges.outside ? spec.bleed : 0) + (edges.inside ? spec.bleed : 0);
  const extraHeight = (edges.top ? spec.bleed : 0) + (edges.bottom ? spec.bleed : 0);
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return `${round(spec.trimWidth + extraWidth)} × ${round(spec.trimHeight + extraHeight)} in`;
}

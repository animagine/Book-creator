/**
 * Print platform rules. Numbers and sources are documented in docs/PRINT-SPECS.md;
 * keep the two in sync.
 */

export interface TrimSize {
  readonly label: string;
  readonly width: number; // inches
  readonly height: number; // inches
}

/** Which edges get bleed. "outside" is the edge away from the spine. */
export interface BleedEdges {
  readonly top: boolean;
  readonly bottom: boolean;
  readonly outside: boolean;
  readonly inside: boolean;
}

export interface GutterRule {
  readonly maxPages: number;
  readonly inside: number; // inches
}

export interface PlatformPreset {
  readonly id: PlatformId;
  readonly name: string;
  readonly description: string;
  readonly trimSizes: readonly TrimSize[];
  readonly defaultTrim: TrimSize;
  readonly bleed: number; // inches, 0 = no bleed
  readonly bleedEdges: BleedEdges;
  /** Minimum distance from trim for top, bottom and outside edges. */
  readonly safeMargin: number;
  /** Inside margin grows with page count. Ordered by maxPages ascending. */
  readonly gutterRules: readonly GutterRule[];
  /** Only set where the platform's rule was checked; see docs/PRINT-SPECS.md. */
  readonly minPages?: number;
  readonly maxPages?: number;
  readonly sourceUrl?: string;
}

export type PlatformId = "kdp" | "ingramspark" | "lulu" | "home" | "custom";

const size = (width: number, height: number, label?: string): TrimSize => ({
  label: label ?? `${width} × ${height} in`,
  width,
  height,
});

const LETTER = size(8.5, 11, "8.5 × 11 in (US Letter)");
const A4 = size(8.27, 11.69, "8.27 × 11.69 in (A4)");

const OUTSIDE_TOP_BOTTOM: BleedEdges = { top: true, bottom: true, outside: true, inside: false };
const ALL_EDGES: BleedEdges = { top: true, bottom: true, outside: true, inside: true };
const NO_EDGES: BleedEdges = { top: false, bottom: false, outside: false, inside: false };

const KDP_GUTTER: readonly GutterRule[] = [
  { maxPages: 150, inside: 0.375 },
  { maxPages: 300, inside: 0.5 },
  { maxPages: 500, inside: 0.625 },
  { maxPages: 700, inside: 0.75 },
  { maxPages: 828, inside: 0.875 },
];

export const PRESETS: Readonly<Record<PlatformId, PlatformPreset>> = {
  kdp: {
    id: "kdp",
    name: "Amazon KDP",
    description: "Paperback on Amazon. Bleed on top, bottom and outside edges.",
    trimSizes: [
      LETTER,
      size(8.25, 11),
      size(8.5, 8.5),
      size(8, 10),
      size(7, 10),
      size(6, 9),
      size(5.5, 8.5),
    ],
    defaultTrim: LETTER,
    bleed: 0.125,
    bleedEdges: OUTSIDE_TOP_BOTTOM,
    safeMargin: 0.375,
    gutterRules: KDP_GUTTER,
    minPages: 24,
    maxPages: 828,
    sourceUrl: "https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6",
  },
  ingramspark: {
    id: "ingramspark",
    name: "IngramSpark",
    description: "Bookstores and libraries. Bleed on top, bottom and outside edges.",
    trimSizes: [LETTER, size(8.5, 8.5), size(8, 10), size(7, 10), size(6, 9)],
    defaultTrim: LETTER,
    bleed: 0.125,
    bleedEdges: OUTSIDE_TOP_BOTTOM,
    safeMargin: 0.5,
    gutterRules: [{ maxPages: Infinity, inside: 0.5 }],
    sourceUrl:
      "https://help.ingramspark.com/hc/en-us/articles/5338623781005-How-to-Add-Bleed-to-an-InDesign-Interior-File",
  },
  lulu: {
    id: "lulu",
    name: "Lulu",
    description: "Print on demand. Bleed on all four edges.",
    trimSizes: [LETTER, A4, size(8.5, 8.5), size(6, 9)],
    defaultTrim: LETTER,
    bleed: 0.125,
    bleedEdges: ALL_EDGES,
    safeMargin: 0.5,
    gutterRules: [{ maxPages: Infinity, inside: 0.5 }],
    sourceUrl: "https://help.lulu.com/en/support/solutions/articles/64000255584",
  },
  home: {
    id: "home",
    name: "Home printer or screen",
    description: "No bleed. Good for printing at home or sharing as a PDF.",
    trimSizes: [LETTER, A4],
    defaultTrim: LETTER,
    bleed: 0,
    bleedEdges: NO_EDGES,
    safeMargin: 0.25,
    gutterRules: [{ maxPages: Infinity, inside: 0.25 }],
  },
  custom: {
    id: "custom",
    name: "Custom",
    description: "Set your own size and bleed.",
    trimSizes: [LETTER],
    defaultTrim: LETTER,
    bleed: 0.125,
    bleedEdges: ALL_EDGES,
    safeMargin: 0.375,
    gutterRules: [{ maxPages: Infinity, inside: 0.375 }],
  },
};

export const PLATFORM_IDS = Object.keys(PRESETS) as PlatformId[];

export const isPlatformId = (value: string): value is PlatformId =>
  (PLATFORM_IDS as string[]).includes(value);

/** Inside margin for a book with `pageCount` pages; falls back to the largest rule. */
export function insideMarginFor(rules: readonly GutterRule[], pageCount: number): number {
  const match = rules.find((rule) => pageCount <= rule.maxPages);
  const fallback = rules[rules.length - 1];
  return (match ?? fallback)?.inside ?? 0;
}

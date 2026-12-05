# Changelog

All notable changes are listed here, newest first. Each feature lands as its own commit so a break can be traced to one change.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Fixed

- Pages deploys retry once (#10): if Pages answers "try again later", the workflow waits 90 seconds and deploys the same artifact again before failing. Push-triggered deploys failed this way right after merges, while manual ones always worked.
- Pages deploy re-runs (#5): each attempt now uploads and deploys its own uniquely named artifact (`github-pages-<attempt>`). Before, a re-run left two `github-pages` artifacts in the same run, and `deploy-pages` needs exactly one. A fresh manual run deployed Phase 3 successfully on 2026-12-05.
- Deploys run on every push to `main` again (martin's call, now that #5 is understood). You can still run one manually from the Actions tab.

### Changed

- Deploys to GitHub Pages are manual for now (Actions > "Deploy to GitHub Pages" > Run workflow). Pushes to main no longer deploy on their own while Pages keeps failing on GitHub's side (#5). CI still tests every PR and push.

- The PDF library now loads on first use: when a PDF is imported or the book is downloaded. The first page load's JavaScript went from 609 KB (248 KB gzipped) to 36 KB (13 KB gzipped).

### Added

- Preview step between Back page and Download (`src/main.ts`).
- 3D book preview (`src/features/preview/`): a three.js book with curling page turns, a spine shadow and a soft drop shadow. You can turn pages with buttons, arrow keys, a tap on either half, or a swipe. How it stays light:
  - three.js (about 130 KB gzipped) and pdf.js load only when the Preview step opens. pdf.js loads only if the book has PDF pages.
  - It renders only while something moves. Nothing redraws when the book is still.
  - Page curl is calculated in the vertex shader from a closed-form formula, and every page shares one 24-segment mesh.
  - Textures are sized to the screen (512 to 1536 px) and exist only for leaves near the open spread. Far ones are freed as you turn.
  - Pages hidden in the stacks aren't drawn.
  - Leaving the step disposes every texture, the renderer and the WebGL context.
  - Pixel ratio is capped at 2. Antialiasing is off on high-density screens, which don't need it.
  - Reduced motion: turns happen instantly. No WebGL: a clear message, and the download still works.
- Spread maths (`src/core/spreads.ts`): pairs pages into leaves, describes the open spread, picks texture sizes from the screen (512, 1024 or 1536 px, never more), and picks which leaves need textures near the open spread.
- Page rasterizer (`src/lib/raster/`): draws a page as it looks after trimming, with art placed exactly where the PDF puts it. Images are decoded already shrunk. PDF pages use pdf.js, which loads only the first time a PDF page needs drawing.
- Dependencies: `three` and `pdfjs-dist`, both loaded only by the preview step.
- Step events (`src/app/step-events.ts`): each step's container gets `step:enter` and `step:leave` events, so heavy features can load only when shown and pause when hidden.

## [0.2.0] - 2026-12-05

### Added

- Cool minimal theme (`src/styles/main.css`): slate neutrals with one teal accent, hairline borders, soft shadows and more whitespace. Options are roomy cards (16–24px padding, 12–16px gaps) that are clickable across the whole card. Every text colour pair is AA-checked and noted in the file.
- Guided steps (`src/features/steps/`): Print setup, Cover, Inside pages, Back page and Download, one at a time. Progress list you can jump around in, Back and Next buttons, and Skip on optional steps that are still empty. Focus moves to each step's heading. The download step warns when there's no cover.
- Cover and back page pickers (`src/features/page-slot/`): one reusable component that holds a single page, with preview, DPI badge, Replace and Remove. A multi-page PDF uses its first page and says so.
- Cover page and back page in the book model and PDF (`src/core/book.ts`). The cover is page 1. The back page is always last and on an even page, with a blank added before it if needed. Cover and back images are included in the DPI checks.

### Changed

- Panel headings lost their numbers (the step progress shows them now), and the step bar no longer widens the page on phones.
- Moved the thumbnail cache to `src/lib/thumbnails.ts` so the page list and the cover picker share it.
- Moved file reading from `features/import/` to `src/lib/files/` so other features (like the cover picker) can use it without importing another feature.

## [0.1.0] - 2026-12-05

### Added

- CI workflow: type check, tests and build on every pull request. Deploy workflow: publishes the app to GitHub Pages on every push to `main`, after tests pass.
- App wiring (`src/main.ts`) and mobile-first, WCAG 2.1 AA styles (`src/styles/main.css`): 44px touch targets, visible focus, skip link, AA colour contrast, reduced-motion support. Tested end to end in Chromium: import of all four formats, keyboard reorder, custom size validation and PDF download.
- Download panel (`src/features/export/`): title and author, a summary, pre-flight checks (errors block, warnings don't), and a Download PDF button with a busy state.
- Settings panel (`src/features/settings/`): pick a platform, a trim size or a custom size, custom bleed amount and edges, fit or fill, and blank backs. Shows the final PDF page size including bleed. Invalid sizes show an inline error and don't change the book.
- PDF compiler (`src/features/compile/`): builds the book with MediaBox, BleedBox and TrimBox per page, blank backs, fit or fill placement, title and author metadata. Source PDFs are loaded once and embedded as vector pages; blank source pages are handled.
- Page list (`src/features/page-list/`): thumbnails, move up/down and remove buttons that work by keyboard, focus kept on the moved page, and a per-page print DPI badge.
- Book checks (`src/core/quality.ts`): empty book, platform page limits and images below 300 DPI.
- Import pages (`src/features/import/`): PNG, JPG, WebP (converted to PNG) and PDF (one page item per PDF page). Files are identified by their bytes, not their names. Bad files are reported one by one without stopping the rest.
- Shared store (`src/app/store.ts`), screen reader announcer and a small DOM helper.
- Print platform presets for Amazon KDP, IngramSpark, Lulu, home printing and custom sizes (`src/core/presets.ts`), with sources in `docs/PRINT-SPECS.md`.
- Page geometry: bleed per edge (outside edge flips between left and right pages), safe area, KDP's page-count-based inside margin, fit/fill placement and print DPI (`src/core/geometry.ts`).
- Book model: reorder, remove, and the printed page order with optional blank backs (`src/core/book.ts`).
- Project scaffold: Vite + TypeScript, Vitest, docs folder, changelog.

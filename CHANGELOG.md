# Changelog

All notable changes are listed here, newest first. Each feature lands as its own commit so a break can be traced to one change.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Import pages (`src/features/import/`): PNG, JPG, WebP (converted to PNG) and PDF (one page item per PDF page). Files are identified by their bytes, not their names. Bad files are reported one by one without stopping the rest.
- Shared store (`src/app/store.ts`), screen reader announcer and a small DOM helper.
- Print platform presets for Amazon KDP, IngramSpark, Lulu, home printing and custom sizes (`src/core/presets.ts`), with sources in `docs/PRINT-SPECS.md`.
- Page geometry: bleed per edge (outside edge flips between left and right pages), safe area, KDP's page-count-based inside margin, fit/fill placement and print DPI (`src/core/geometry.ts`).
- Book model: reorder, remove, and the printed page order with optional blank backs (`src/core/book.ts`).
- Project scaffold: Vite + TypeScript, Vitest, docs folder, changelog.

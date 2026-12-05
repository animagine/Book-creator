# Architecture

## The short version

The app is a static website. There is no server: the browser reads your files, builds the PDF, and hands it back as a download.

It's split into **features**, and each feature is a self-contained folder. Think of it like a kitchen brigade: the person on sauces doesn't touch the grill, and everyone hands plates through the pass (the shared state). If the grill breaks, the sauces still work, and you know exactly which station to look at.

## Folder layout

```
src/
  core/          Pure logic, no DOM. Units, presets, page geometry, book state rules.
  lib/files/     Shared file reading: format detection, image sizes, PDF splitting.
  lib/raster/    Draws pages to canvases (for previews). pdf.js loads lazily here.
  features/
    steps/       The guided flow that shows one step at a time.
    settings/    Pick the platform, trim size, bleed and layout options.
    page-slot/   Holds one page: used for the cover and the back page.
    import/      Turn dropped files into page items (PNG, JPG, WebP, PDF).
    page-list/   Show pages, reorder and remove them.
    compile/     Build the print-ready PDF from settings + pages.
    preview/     3D book preview (three.js, loaded only when the step opens).
    export/      The "Download PDF" panel and its checks.
  app/           The store that holds state, the announcer and a DOM helper.
  main.ts        Wiring: lists the steps and which features each one mounts.
  styles/        Global styles and design tokens.
```

## Rules every feature follows

1. **Core is pure.** Files in `src/core/` never touch the DOM or do I/O. They take data and return data, so they are easy to test.
2. **Features don't import each other.** A feature may import from `core/`, `lib/` and `app/`, never from another feature's folder. They talk only through the store. Code two features need goes in `lib/`.
3. **One entry point per feature.** Each UI feature exports a `mount…(container, store)` function and returns an `unmount` function.
4. **Errors are values at boundaries.** Anything that reads user files returns a result (`{ ok: true, value }` or `{ ok: false, error }`) instead of throwing, so the UI can show a clear message.
5. **Accessible by default.** WCAG 2.1 AA: semantic HTML, every control is keyboard-usable, reorder works with buttons (not drag only), and status changes are announced through a live region.

## Data flow

```
files ──► import ──► store.pages ──► page-list (reorder/remove)
                         │
settings ──► store.settings
                         │
                         ▼
                      compile ──► PDF bytes ──► export (download)
```

## Heavy features load late

Anything big (three.js, pdf.js) is behind a dynamic `import()`, so the first visit only downloads the core app. Features that use the GPU listen for the `step:enter` and `step:leave` events (`src/app/step-events.ts`). They build their scene on enter and free all of it on leave.

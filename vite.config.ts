import { defineConfig } from "vitest/config";

// `base: "./"` keeps asset paths relative so the build works on GitHub Pages
// under /<repo-name>/ as well as from any static host.
export default defineConfig({
  base: "./",
  build: {
    // three.js and the PDF libraries are big, but each loads lazily in its own chunk,
    // so a large chunk here doesn't slow the first page load.
    chunkSizeWarningLimit: 1400,
  },
  test: {
    environment: "node",
  },
});

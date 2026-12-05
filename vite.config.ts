import { defineConfig } from "vitest/config";

// `base: "./"` keeps asset paths relative so the build works on GitHub Pages
// under /<repo-name>/ as well as from any static host.
export default defineConfig({
  base: "./",
  test: {
    environment: "node",
  },
});

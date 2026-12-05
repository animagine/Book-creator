# Book-creator

Easily compile and create your coloring book without the hassle of setting up the pages in design software.

Add your pages (PNG, JPG, WebP or PDF), choose where you'll print (Amazon KDP, IngramSpark, Lulu, home printing, or a custom size), and download a print-ready PDF with the right trim size, bleed and safe margins.

Everything runs in your browser. Your files never leave your computer.

## Use it online

Once merged to `main`, the app is published at https://animagine.github.io/Book-creator/

## Run it locally

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm run dev      # start the app at http://localhost:5173
npm test         # run the unit tests
npm run build    # type-check and build the static site into dist/
```

## Docs

- [Architecture](docs/ARCHITECTURE.md): how the app is split into features, and the rules each one follows.
- [Print specs](docs/PRINT-SPECS.md): the trim, bleed and margin rules per print platform, with sources.
- [Changelog](CHANGELOG.md): what changed, feature by feature.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).

# Print specs

The numbers the app uses for each print platform. Checked on 2026-12-05. Platforms change their rules, so re-check the sources before relying on them for a big print run.

All sizes are in inches. 1 inch = 72 PDF points.

## Terms

- **Trim size**: the final size of the printed page after cutting.
- **Bleed**: extra image past the trim line, so a cut that drifts slightly doesn't leave a white sliver.
- **Safe margin**: keep important art and text at least this far inside the trim line.
- **Inside (gutter) margin**: the edge at the spine. Thicker books need more, because pages curve into the binding.

## Amazon KDP (paperback)

- Bleed: 0.125 on the **top, bottom and outside** edges. No bleed on the inside edge.
- PDF page size with bleed: trim width + 0.125, trim height + 0.25. Example: 8.5 × 11 becomes 8.625 × 11.25.
- Outside, top and bottom margins: at least 0.375 with bleed, 0.25 without.
- Inside margin by total page count: 24–150: 0.375, 151–300: 0.5, 301–500: 0.625, 501–700: 0.75, 701–828: 0.875.
- Minimum page count: 24 (black ink or premium color on white paper).
- Source: [KDP: Set trim size, bleed and margins](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6)

## IngramSpark

- Bleed: 0.125 on the **top, bottom and outside** edges. No bleed on the inside edge.
- PDF page size with bleed: trim width + 0.125, trim height + 0.25.
- Safe margin: at least 0.5 from the trim for anything that doesn't bleed.
- Source: [IngramSpark: How to add bleed to an InDesign interior file](https://help.ingramspark.com/hc/en-us/articles/5338623781005-How-to-Add-Bleed-to-an-InDesign-Interior-File)

## Lulu

- Bleed: 0.125 on **all four** edges.
- PDF page size with bleed: trim width + 0.25, trim height + 0.25. Example: 6 × 9 becomes 6.25 × 9.25.
- Safe margin: at least 0.5 from the trim.
- Source: [Lulu: Full bleed](https://help.lulu.com/en/support/solutions/articles/64000255584)

## Home printing / screen

- No bleed. Desktop printers can't print to the edge, so the app keeps a 0.25 margin.

## Image resolution

300 DPI at printed size is the common print standard. The app warns when an image would print below that. A 8.5 × 11 page at 300 DPI needs about 2550 × 3300 pixels.

## How pages are laid out

- Page 1 is a right-hand (recto) page. Odd pages are on the right, even pages on the left.
- "Outside" means the right edge on odd pages and the left edge on even pages. The inside margin is on the opposite side.
- With **blank backs** on (the default for coloring books), each design is followed by a blank page so markers don't bleed through onto the next design.
- The **cover page** is page 1. With blank backs on, it gets a blank behind it too, so the first design starts on a right-hand page.
- The **back page** is always the last page and always lands on an even (left-hand) page, so it faces outward on the last sheet. The app adds one blank before it when needed.
- Note: for Amazon KDP, IngramSpark and Lulu print books, the printed cover (front, spine and back as one wraparound image) is uploaded as a **separate file**. The cover and back pages here are part of the interior PDF, which is right for home printing, screen reading and books with a title page.

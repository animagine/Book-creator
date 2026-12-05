import type { PageItem } from "../core/book";

/**
 * Object URLs for image thumbnails. Each URL holds memory until revoked, so we keep one
 * per page and drop the ones whose page is gone.
 */
export function createThumbnailCache() {
  const urls = new Map<string, string>();

  /** Revokes URLs for pages that are no longer shown. */
  function keepOnly(pages: readonly (PageItem | null)[]): void {
    const live = new Set(pages.filter((p): p is PageItem => p !== null).map((page) => page.id));
    for (const [id, url] of urls) {
      if (live.has(id)) continue;
      URL.revokeObjectURL(url);
      urls.delete(id);
    }
  }

  function urlFor(page: PageItem): string | null {
    if (page.kind !== "image") return null;
    const existing = urls.get(page.id);
    if (existing) return existing;
    const type = page.format === "png" ? "image/png" : "image/jpeg";
    const url = URL.createObjectURL(new Blob([page.bytes as BlobPart], { type }));
    urls.set(page.id, url);
    return url;
  }

  const clear = () => keepOnly([]);

  return { urlFor, keepOnly, clear };
}

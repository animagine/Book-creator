import { announce } from "../../app/announce";
import { el } from "../../app/dom";
import type { AppState, Store } from "../../app/store";
import type { PageItem } from "../../core/book";
import { imageDpiByPage, MIN_PRINT_DPI } from "../../core/quality";
import { ACCEPTED_TYPES, readFileAsPages } from "../../lib/files";
import { createThumbnailCache } from "../../lib/thumbnails";

export type SlotKey = "cover" | "backPage";

export interface PageSlotOptions {
  readonly slot: SlotKey;
  readonly heading: string;
  readonly description: string;
}

/** Picks the first page from a file. A multi-page PDF is allowed, but only page 1 is used. */
async function firstPageOf(file: File): Promise<{ page: PageItem; note: string } | { error: string }> {
  const result = await readFileAsPages(file);
  if (!result.ok) return { error: result.error };
  const [page] = result.value;
  if (!page) return { error: `"${file.name}" has no pages.` };
  const note = result.value.length > 1 ? `Used page 1 of ${result.value.length} from "${file.name}".` : "";
  return { page, note };
}

/**
 * A slot that holds exactly one page, used for the cover and the back page.
 * Empty: shows a file picker. Filled: shows a preview with Replace and Remove.
 */
export function mountPageSlot(container: HTMLElement, store: Store, options: PageSlotOptions): () => void {
  const { slot } = options;
  const inputId = `${slot}-file`;
  const headingId = `${slot}-heading`;
  const thumbnails = createThumbnailCache();

  const input = el("input", { type: "file", id: inputId, accept: ACCEPTED_TYPES, class: "visually-hidden" });
  const message = el("p", { class: "slot-message", "aria-live": "polite" });
  const body = el("div", { class: "slot-body" });
  const section = el("section", { class: "panel", "aria-labelledby": headingId }, [
    el("h2", { id: headingId, tabindex: "-1" }, [options.heading]),
    el("p", { class: "lead" }, [options.description]),
    body,
    input,
    message,
  ]);

  const chooseLabel = (text: string, primary: boolean) =>
    el("label", { for: inputId, class: primary ? "button button-primary" : "button" }, [text]);

  function emptyView() {
    return el("div", { class: "drop-zone" }, [
      el("p", {}, ["Drag an image or PDF here, or"]),
      chooseLabel("Choose a file", true),
      el("p", { class: "hint" }, ["PNG, JPG, WebP or PDF. For a PDF, the first page is used."]),
    ]);
  }

  function filledView(page: PageItem, dpi: number | undefined) {
    const url = thumbnails.urlFor(page);
    const preview = url
      ? el("img", { src: url, alt: `Preview of ${page.label}`, class: "slot-preview" })
      : el("div", { class: "slot-preview thumb-pdf", role: "img", "aria-label": `PDF page: ${page.label}` }, ["PDF"]);
    const lowRes = dpi !== undefined && dpi < MIN_PRINT_DPI;
    return el("div", { class: "slot-filled" }, [
      preview,
      el("div", { class: "slot-info" }, [
        el("p", { class: "page-label" }, [page.label]),
        el("p", { class: lowRes ? "page-detail is-warning" : "page-detail" }, [
          dpi === undefined ? "PDF page" : `${dpi} DPI${lowRes ? ", may print blurry" : ""}`,
        ]),
        el("div", { class: "slot-actions" }, [
          chooseLabel("Replace", false),
          el("button", { type: "button", class: "button", "data-action": "remove" }, ["Remove"]),
        ]),
      ]),
    ]);
  }

  function render(state: AppState): void {
    const page = state[slot];
    thumbnails.keepOnly([page]);
    const dpi = page ? imageDpiByPage(state, state.spec, state.layout).get(page.id) : undefined;
    body.replaceChildren(page ? filledView(page, dpi) : emptyView());
  }

  async function setFromFile(file: File | undefined): Promise<void> {
    if (!file) return;
    const picked = await firstPageOf(file);
    if ("error" in picked) {
      message.textContent = picked.error;
      message.classList.add("is-error");
      return;
    }
    message.textContent = picked.note;
    message.classList.remove("is-error");
    store.update((state) => ({ ...state, [slot]: picked.page }));
    announce(`${options.heading}: ${picked.page.label} added.`);
  }

  function remove(): void {
    store.update((state) => ({ ...state, [slot]: null }));
    message.textContent = "";
    announce(`${options.heading} removed.`);
    input.focus(); // the visible "Choose a file" label shows its focus ring
  }

  const onChange = () => {
    void setFromFile(input.files?.[0]);
    input.value = "";
  };
  const onClick = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest('[data-action="remove"]')) remove();
  };
  const onDragOver = (event: DragEvent) => event.preventDefault();
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    void setFromFile(event.dataTransfer?.files[0]);
  };

  input.addEventListener("change", onChange);
  body.addEventListener("click", onClick);
  body.addEventListener("dragover", onDragOver);
  body.addEventListener("drop", onDrop);
  const unsubscribe = store.subscribe((state, previous) => {
    if (state[slot] !== previous[slot] || state.spec !== previous.spec || state.layout !== previous.layout) render(state);
  });
  render(store.get());
  container.append(section);

  return () => {
    unsubscribe();
    input.removeEventListener("change", onChange);
    body.removeEventListener("click", onClick);
    body.removeEventListener("dragover", onDragOver);
    body.removeEventListener("drop", onDrop);
    thumbnails.clear();
    section.remove();
  };
}

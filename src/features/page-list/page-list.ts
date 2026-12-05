import { announce } from "../../app/announce";
import { el } from "../../app/dom";
import type { AppState, Store } from "../../app/store";
import { movePage, removePageById, type PageItem } from "../../core/book";
import { imageDpiByPage, MIN_PRINT_DPI } from "../../core/quality";
import { createThumbnailCache } from "../../lib/thumbnails";

type Action = "up" | "down" | "remove";

/** "Arrange pages" section: ordered list with move up, move down and remove buttons. */
export function mountPageList(container: HTMLElement, store: Store): () => void {
  const thumbnails = createThumbnailCache();
  const list = el("ol", { class: "page-list" });
  const empty = el("p", { class: "hint" }, ["No pages yet. Add some above."]);
  const section = el("section", { class: "panel", "aria-labelledby": "pages-heading" }, [
    el("h2", { id: "pages-heading" }, ["3. Arrange your pages"]),
    empty,
    list,
  ]);

  function actionButton(action: Action, page: PageItem, index: number, count: number) {
    const labels: Record<Action, [string, string]> = {
      up: ["↑", `Move ${page.label} up`],
      down: ["↓", `Move ${page.label} down`],
      remove: ["Remove", `Remove ${page.label}`],
    };
    const disabled = (action === "up" && index === 0) || (action === "down" && index === count - 1);
    const [text, ariaLabel] = labels[action];
    return el(
      "button",
      { type: "button", class: `button button-${action}`, "aria-label": ariaLabel, "data-action": action, "data-id": page.id, disabled },
      [text],
    );
  }

  function pageRow(page: PageItem, index: number, count: number, dpi: number | undefined) {
    const url = thumbnails.urlFor(page);
    const preview = url
      ? el("img", { src: url, alt: "", class: "thumb", loading: "lazy" })
      : el("div", { class: "thumb thumb-pdf", "aria-hidden": "true" }, ["PDF"]);
    const lowRes = dpi !== undefined && dpi < MIN_PRINT_DPI;
    const detail = dpi === undefined ? "PDF page" : `${dpi} DPI${lowRes ? ", may print blurry" : ""}`;

    return el("li", { class: "page-row", "data-id": page.id }, [
      preview,
      el("div", { class: "page-info" }, [
        el("span", { class: "page-number" }, [`Page ${index + 1}`]),
        el("span", { class: "page-label" }, [page.label]),
        el("span", { class: lowRes ? "page-detail is-warning" : "page-detail" }, [detail]),
      ]),
      el("div", { class: "page-actions" }, [
        actionButton("up", page, index, count),
        actionButton("down", page, index, count),
        actionButton("remove", page, index, count),
      ]),
    ]);
  }

  function render(state: AppState): void {
    thumbnails.keepOnly(state.pages);
    const dpi = imageDpiByPage(state, state.spec, state.layout);
    empty.hidden = state.pages.length > 0;
    list.replaceChildren(
      ...state.pages.map((page, index) => pageRow(page, index, state.pages.length, dpi.get(page.id))),
    );
  }

  /** After re-render, put focus back on the same control so keyboard users don't lose their place. */
  function restoreFocus(id: string, action: Action): void {
    const sameButton = list.querySelector<HTMLButtonElement>(`button[data-id="${id}"][data-action="${action}"]`);
    const target = sameButton && !sameButton.disabled ? sameButton : list.querySelector<HTMLButtonElement>(`button[data-id="${id}"]:not([disabled])`);
    (target ?? list.querySelector<HTMLButtonElement>("button:not([disabled])"))?.focus();
  }

  function onClick(event: MouseEvent): void {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-action]");
    if (!button) return;
    const id = button.dataset.id ?? "";
    const action = button.dataset.action as Action;
    const { pages } = store.get();
    const index = pages.findIndex((page) => page.id === id);
    const page = pages[index];
    if (!page) return;

    if (action === "remove") {
      store.update((state) => ({ ...state, pages: removePageById(state.pages, id) }));
      announce(`Removed ${page.label}.`);
      const neighbour = store.get().pages[Math.min(index, store.get().pages.length - 1)];
      if (neighbour) restoreFocus(neighbour.id, "remove");
      return;
    }
    const to = action === "up" ? index - 1 : index + 1;
    store.update((state) => ({ ...state, pages: movePage(state.pages, index, to) }));
    announce(`${page.label} is now page ${to + 1}.`);
    restoreFocus(id, action);
  }

  list.addEventListener("click", onClick);
  const unsubscribe = store.subscribe((state, previous) => {
    const changed = state.pages !== previous.pages || state.cover !== previous.cover || state.backPage !== previous.backPage || state.spec !== previous.spec || state.layout !== previous.layout;
    if (changed) render(state);
  });
  render(store.get());
  container.append(section);

  return () => {
    unsubscribe();
    list.removeEventListener("click", onClick);
    thumbnails.clear();
    section.remove();
  };
}

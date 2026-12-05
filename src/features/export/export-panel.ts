import { announce } from "../../app/announce";
import { el } from "../../app/dom";
import type { AppState, Store } from "../../app/store";
import { printedSequence } from "../../core/book";
import { PRESETS } from "../../core/presets";
import { checkBook } from "../../core/quality";
import { compileBook, downloadPdf, pdfFileName } from "../compile";

/** "Download" section: title, author, pre-flight checks and the download button. */
export function mountExportPanel(container: HTMLElement, store: Store): () => void {
  const title = el("input", { id: "book-title", type: "text", autocomplete: "off" });
  const author = el("input", { id: "book-author", type: "text", autocomplete: "name" });
  const summary = el("p", { class: "summary" });
  const checks = el("ul", { class: "check-list" });
  const status = el("p", { class: "status", role: "alert" });
  const button = el("button", { type: "submit", class: "button button-primary button-large" }, ["Download PDF"]);

  const form = el("form", { class: "export-form", novalidate: true }, [
    el("div", { class: "field" }, [el("label", { for: "book-title" }, ["Book title"]), title]),
    el("div", { class: "field" }, [el("label", { for: "book-author" }, ["Author (optional)"]), author]),
    summary,
    checks,
    button,
    status,
  ]);
  const section = el("section", { class: "panel", "aria-labelledby": "export-heading" }, [
    el("h2", { id: "export-heading", tabindex: "-1" }, ["Download your book"]),
    form,
  ]);

  const limitsFor = (state: AppState) => {
    const { minPages, maxPages } = PRESETS[state.spec.platformId];
    return { minPages, maxPages };
  };

  function render(state: AppState): void {
    const total = printedSequence(state, state.layout.blankBacks).length;
    const extras = [state.cover ? "a cover" : "", state.backPage ? "a back page" : ""].filter(Boolean).join(" and ");
    summary.textContent = `${PRESETS[state.spec.platformId].name}, ${state.spec.trimWidth} × ${state.spec.trimHeight} in, ${total} printed page${total === 1 ? "" : "s"}${extras ? `, with ${extras}` : ""}.`;
    const results = checkBook(state, state.spec, state.layout, limitsFor(state));
    checks.replaceChildren(...results.map((check) => el("li", { class: `check check-${check.level}` }, [check.message])));
  }

  async function onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const state = store.get();
    const blocking = checkBook(state, state.spec, state.layout, limitsFor(state)).filter((c) => c.level === "error");
    if (blocking.length > 0) {
      status.textContent = blocking.map((c) => c.message).join(" ");
      return;
    }

    button.disabled = true;
    button.textContent = "Building your PDF…";
    status.textContent = "";
    announce("Building your PDF.");
    const result = await compileBook({ ...state, title: title.value, author: author.value });
    button.disabled = false;
    button.textContent = "Download PDF";

    if (!result.ok) {
      status.textContent = result.error;
      return;
    }
    downloadPdf(result.value, pdfFileName(title.value));
    announce("Your PDF is ready and downloading.");
  }

  const onInput = () =>
    store.update((state) => ({ ...state, meta: { title: title.value, author: author.value } }));
  const submitHandler = (event: Event) => void onSubmit(event);

  form.addEventListener("submit", submitHandler);
  form.addEventListener("input", onInput);
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.pages !== previous.pages || state.cover !== previous.cover || state.backPage !== previous.backPage || state.spec !== previous.spec || state.layout !== previous.layout) render(state);
  });
  render(store.get());
  container.append(section);

  return () => {
    unsubscribe();
    form.removeEventListener("submit", submitHandler);
    form.removeEventListener("input", onInput);
    section.remove();
  };
}

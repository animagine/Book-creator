import { announce } from "../../app/announce";
import { el } from "../../app/dom";
import type { Store } from "../../app/store";
import { ACCEPTED_TYPES, readFiles } from "../../lib/files";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** "Add pages" section: a file picker plus a drop zone. Appends pages to the store. */
export function mountImportPanel(container: HTMLElement, store: Store): () => void {
  const input = el("input", {
    type: "file",
    id: "page-files",
    accept: ACCEPTED_TYPES,
    multiple: true,
    class: "visually-hidden",
  });
  const errorList = el("ul", { class: "error-list", "aria-live": "polite" });
  const dropZone = el("div", { class: "drop-zone" }, [
    el("p", {}, ["Drag your pages here, or"]),
    el("label", { for: "page-files", class: "button button-primary" }, ["Choose files"]),
    input,
    el("p", { class: "hint" }, ["PNG, JPG, WebP or PDF. A PDF with many pages adds every page."]),
  ]);
  const section = el("section", { class: "panel", "aria-labelledby": "import-heading" }, [
    el("h2", { id: "import-heading", tabindex: "-1" }, ["Add your inside pages"]),
    dropZone,
    errorList,
  ]);

  async function addFiles(files: readonly File[]): Promise<void> {
    if (files.length === 0) return;
    dropZone.setAttribute("aria-busy", "true");
    const { pages, errors } = await readFiles(files);
    dropZone.removeAttribute("aria-busy");

    store.update((state) => (pages.length ? { ...state, pages: [...state.pages, ...pages] } : state));
    errorList.replaceChildren(...errors.map((message) => el("li", {}, [message])));

    const parts = [pages.length ? `${plural(pages.length, "page")} added.` : "", errors.length ? `${plural(errors.length, "file")} couldn't be added.` : ""];
    announce(parts.filter(Boolean).join(" "));
  }

  const onChange = () => {
    void addFiles(Array.from(input.files ?? []));
    input.value = ""; // allow picking the same file again
  };
  const onDragOver = (event: DragEvent) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  };
  const onDragLeave = () => dropZone.classList.remove("is-dragging");
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
    void addFiles(Array.from(event.dataTransfer?.files ?? []));
  };

  input.addEventListener("change", onChange);
  dropZone.addEventListener("dragover", onDragOver);
  dropZone.addEventListener("dragleave", onDragLeave);
  dropZone.addEventListener("drop", onDrop);
  container.append(section);

  return () => {
    input.removeEventListener("change", onChange);
    dropZone.removeEventListener("dragover", onDragOver);
    dropZone.removeEventListener("dragleave", onDragLeave);
    dropZone.removeEventListener("drop", onDrop);
    section.remove();
  };
}

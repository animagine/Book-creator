import { announce } from "../../app/announce";
import { el } from "../../app/dom";
import type { AppState, Store } from "../../app/store";
import type { FitMode } from "../../core/geometry";
import { isPlatformId, PLATFORM_IDS, PRESETS } from "../../core/presets";
import type { PrintSpec } from "../../core/print-spec";
import {
  bleedEdgeMode,
  changeBleed,
  changePlatform,
  changeTrim,
  describePageSize,
  type BleedEdgeMode,
} from "./spec-edits";

const CUSTOM_SIZE = "custom";

const numberField = (id: string, label: string, describedBy: string) =>
  el("div", { class: "field" }, [
    el("label", { for: id }, [label]),
    el("input", { id, type: "number", inputmode: "decimal", step: "0.01", min: "0", "aria-describedby": describedBy }),
  ]);

/** "Choose where you'll print" section: platform, trim size, bleed (custom only) and layout. */
export function mountSettingsPanel(container: HTMLElement, store: Store): () => void {
  const platformOptions = PLATFORM_IDS.map((id) => {
    const preset = PRESETS[id];
    const inputId = `platform-${id}`;
    return el("div", { class: "choice" }, [
      el("input", { type: "radio", name: "platform", id: inputId, value: id }),
      el("label", { for: inputId }, [
        el("span", { class: "choice-title" }, [preset.name]),
        el("span", { class: "choice-hint" }, [preset.description]),
      ]),
    ]);
  });

  const trimSelect = el("select", { id: "trim-size" });
  const sizeError = el("p", { id: "size-error", class: "field-error", "aria-live": "polite" });
  const customSize = el("div", { class: "field-row", id: "custom-size" }, [
    numberField("trim-width", "Width (inches)", "size-error"),
    numberField("trim-height", "Height (inches)", "size-error"),
  ]);

  const bleedError = el("p", { id: "bleed-error", class: "field-error", "aria-live": "polite" });
  const bleedEdgeSelect = el("select", { id: "bleed-edges" }, [
    el("option", { value: "outside" }, ["Top, bottom and outside edge"]),
    el("option", { value: "all" }, ["All four edges"]),
  ]);
  const customBleed = el("div", { class: "field-row", id: "custom-bleed" }, [
    numberField("bleed-amount", "Bleed (inches)", "bleed-error"),
    el("div", { class: "field" }, [el("label", { for: "bleed-edges" }, ["Bleed on"]), bleedEdgeSelect]),
  ]);
  const bleedSummary = el("p", { class: "hint", id: "bleed-summary" });

  const fitOptions = (
    [
      ["fit", "Fit inside the safe margins", "Nothing gets cut off. Best for most coloring pages."],
      ["fill", "Fill to the edge", "Art runs past the cut line. Edges may be trimmed."],
    ] as const
  ).map(([value, title, hint]) =>
    el("div", { class: "choice" }, [
      el("input", { type: "radio", name: "fit", id: `fit-${value}`, value }),
      el("label", { for: `fit-${value}` }, [el("span", { class: "choice-title" }, [title]), el("span", { class: "choice-hint" }, [hint])]),
    ]),
  );
  const blankBacks = el("input", { type: "checkbox", id: "blank-backs" });

  const form = el("form", { class: "settings-form", novalidate: true }, [
    el("fieldset", {}, [el("legend", {}, ["Where will you print?"]), el("div", { class: "choices" }, platformOptions)]),
    el("fieldset", {}, [
      el("legend", {}, ["Page size"]),
      el("div", { class: "field" }, [el("label", { for: "trim-size" }, ["Trim size (after cutting)"]), trimSelect]),
      customSize,
      sizeError,
      customBleed,
      bleedError,
      bleedSummary,
    ]),
    el("fieldset", {}, [
      el("legend", {}, ["Layout"]),
      el("div", { class: "choices" }, fitOptions),
      el("div", { class: "choice" }, [
        blankBacks,
        el("label", { for: "blank-backs" }, [
          el("span", { class: "choice-title" }, ["Blank page behind each design"]),
          el("span", { class: "choice-hint" }, ["Stops markers bleeding through onto the next design."]),
        ]),
      ]),
    ]),
  ]);

  const section = el("section", { class: "panel", "aria-labelledby": "settings-heading" }, [
    el("h2", { id: "settings-heading", tabindex: "-1" }, ["Choose where you'll print"]),
    form,
  ]);

  const input = (id: string) => form.querySelector<HTMLInputElement>(`#${id}`)!;
  const setSpec = (spec: PrintSpec) => store.update((state) => ({ ...state, spec }));

  function fillTrimOptions(spec: PrintSpec): void {
    const sizes = PRESETS[spec.platformId].trimSizes;
    trimSelect.replaceChildren(
      ...sizes.map((size, index) => el("option", { value: String(index) }, [size.label])),
      el("option", { value: CUSTOM_SIZE }, ["Custom size…"]),
    );
    const match = sizes.findIndex((s) => s.width === spec.trimWidth && s.height === spec.trimHeight);
    trimSelect.value = match >= 0 && spec.platformId !== "custom" ? String(match) : CUSTOM_SIZE;
  }

  /** Syncs the controls with state. Doesn't touch a field the user is typing in. */
  function render(state: AppState, platformChanged: boolean): void {
    const { spec, layout } = state;
    form.querySelector<HTMLInputElement>(`#platform-${spec.platformId}`)!.checked = true;
    if (platformChanged) fillTrimOptions(spec);

    const isCustomSize = trimSelect.value === CUSTOM_SIZE;
    customSize.hidden = !isCustomSize;
    for (const [id, value] of [["trim-width", spec.trimWidth], ["trim-height", spec.trimHeight], ["bleed-amount", spec.bleed]] as const) {
      const field = input(id);
      if (document.activeElement !== field) field.value = String(value);
    }

    const isCustomPlatform = spec.platformId === "custom";
    customBleed.hidden = !isCustomPlatform;
    if (bleedEdgeMode(spec.bleedEdges) !== "none") bleedEdgeSelect.value = bleedEdgeMode(spec.bleedEdges);
    bleedSummary.textContent =
      spec.bleed > 0
        ? `Bleed: ${spec.bleed} in. Your PDF pages will be ${describePageSize(spec)}.`
        : `No bleed. Your PDF pages will be ${describePageSize(spec)}.`;

    form.querySelector<HTMLInputElement>(`#fit-${layout.fit}`)!.checked = true;
    blankBacks.checked = layout.blankBacks;
  }

  function showError(target: HTMLElement, fields: HTMLInputElement[], message: string): void {
    target.textContent = message;
    fields.forEach((field) => field.setAttribute("aria-invalid", message ? "true" : "false"));
  }

  function onTrimInput(): void {
    const width = input("trim-width");
    const height = input("trim-height");
    const result = changeTrim(store.get().spec, width.valueAsNumber, height.valueAsNumber);
    showError(sizeError, [width, height], result.ok ? "" : result.error);
    if (result.ok) setSpec(result.value);
  }

  function onBleedInput(): void {
    const amount = input("bleed-amount");
    const result = changeBleed(store.get().spec, amount.valueAsNumber, bleedEdgeSelect.value as BleedEdgeMode);
    showError(bleedError, [amount], result.ok ? "" : result.error);
    if (result.ok) setSpec(result.value);
  }

  function onChange(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    if (target.name === "platform" && isPlatformId(target.value)) {
      setSpec(changePlatform(target.value));
      showError(sizeError, [input("trim-width"), input("trim-height")], "");
      showError(bleedError, [input("bleed-amount")], "");
      announce(`${PRESETS[target.value].name} selected.`);
      return;
    }
    if (target === trimSelect) {
      const size = PRESETS[store.get().spec.platformId].trimSizes[Number(target.value)];
      if (size) {
        const result = changeTrim(store.get().spec, size.width, size.height);
        if (result.ok) setSpec(result.value);
      }
      render(store.get(), false); // shows or hides the custom fields
      return;
    }
    if (target === bleedEdgeSelect) return onBleedInput();
    if (target.name === "fit") {
      const fit = target.value as FitMode;
      store.update((state) => ({ ...state, layout: { ...state.layout, fit } }));
      return;
    }
    if (target === blankBacks) {
      store.update((state) => ({ ...state, layout: { ...state.layout, blankBacks: blankBacks.checked } }));
    }
  }

  function onInput(event: Event): void {
    const id = (event.target as HTMLElement).id;
    if (id === "trim-width" || id === "trim-height") onTrimInput();
    if (id === "bleed-amount") onBleedInput();
  }

  const onSubmit = (event: Event) => event.preventDefault();

  form.addEventListener("change", onChange);
  form.addEventListener("input", onInput);
  form.addEventListener("submit", onSubmit);
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.spec !== previous.spec || state.layout !== previous.layout) {
      render(state, state.spec.platformId !== previous.spec.platformId);
    }
  });
  container.append(section);
  render(store.get(), true);

  return () => {
    unsubscribe();
    form.removeEventListener("change", onChange);
    form.removeEventListener("input", onInput);
    form.removeEventListener("submit", onSubmit);
    section.remove();
  };
}

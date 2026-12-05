import { el } from "../../app/dom";
import { STEP_ENTER, STEP_LEAVE } from "../../app/step-events";
import type { AppState, Store } from "../../app/store";
import { clampStep, nextLabel, type StepDefinition } from "./step-logic";

export interface Step extends StepDefinition {
  /** Mounts the step's content. Every step is mounted once and kept, so work isn't lost. */
  readonly mount: (container: HTMLElement, store: Store) => () => void;
}

/**
 * The guided flow: a progress list you can jump around in, one step visible at a time,
 * and Back / Next buttons. Steps are plain feature mounts, so they stay independent.
 */
export function mountSteps(container: HTMLElement, store: Store, steps: readonly Step[]): () => void {
  let current = 0;

  const progressItems = steps.map((step, index) =>
    el("li", { class: "progress-item" }, [
      el("button", { type: "button", class: "progress-button", "data-step": String(index) }, [
        el("span", { class: "progress-index", "aria-hidden": "true" }, [String(index + 1)]),
        el("span", { class: "progress-title" }, [step.title]),
        el("span", { class: "visually-hidden progress-state" }),
      ]),
    ]),
  );
  const progress = el("nav", { class: "progress", "aria-label": "Book steps" }, [el("ol", {}, progressItems)]);

  const panels = steps.map((step) => el("div", { class: "step", "data-step-id": step.id }));
  const unmounts = steps.map((step, index) => step.mount(panels[index]!, store));

  const backButton = el("button", { type: "button", class: "button" }, ["Back"]);
  const nextButton = el("button", { type: "button", class: "button button-primary" }, ["Next"]);
  const stepCount = el("p", { class: "step-count", "aria-hidden": "true" });
  const footer = el("div", { class: "step-nav" }, [backButton, stepCount, nextButton]);

  const root = el("div", { class: "steps" }, [progress, ...panels, footer]);

  function render(state: AppState): void {
    steps.forEach((step, index) => {
      const button = progressItems[index]!.querySelector("button")!;
      const isCurrent = index === current;
      const done = step.isComplete(state);
      if (isCurrent) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      button.classList.toggle("is-done", done);
      const stateText = [done ? "done" : step.optional ? "optional" : "", isCurrent ? "current step" : ""].filter(Boolean).join(", ");
      button.querySelector(".progress-state")!.textContent = stateText ? `, ${stateText}` : "";
      panels[index]!.hidden = !isCurrent;
    });
    backButton.hidden = current === 0;
    const label = nextLabel(steps, current, state);
    nextButton.hidden = label === null;
    if (label) nextButton.textContent = label;
    stepCount.textContent = `Step ${current + 1} of ${steps.length}`;
  }

  /** Moves to a step and puts focus on its heading so screen readers hear where they are. */
  function goTo(index: number): void {
    const previous = current;
    current = clampStep(index, steps.length);
    render(store.get());
    if (previous !== current) {
      panels[previous]?.dispatchEvent(new CustomEvent(STEP_LEAVE));
      panels[current]?.dispatchEvent(new CustomEvent(STEP_ENTER));
    }
    panels[current]?.querySelector<HTMLElement>("h2")?.focus();
    window.scrollTo({ top: 0 });
  }

  const onProgressClick = (event: MouseEvent) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-step]");
    if (button) goTo(Number(button.dataset.step));
  };
  const onBack = () => goTo(current - 1);
  const onNext = () => goTo(current + 1);

  progress.addEventListener("click", onProgressClick);
  backButton.addEventListener("click", onBack);
  nextButton.addEventListener("click", onNext);
  const unsubscribe = store.subscribe((state) => render(state));
  render(store.get());
  container.append(root);

  return () => {
    unsubscribe();
    progress.removeEventListener("click", onProgressClick);
    backButton.removeEventListener("click", onBack);
    nextButton.removeEventListener("click", onNext);
    unmounts.forEach((unmount) => unmount());
    root.remove();
  };
}

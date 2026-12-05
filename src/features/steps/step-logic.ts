import type { AppState } from "../../app/store";

export interface StepDefinition {
  readonly id: string;
  readonly title: string;
  /** Optional steps show "Skip" instead of "Next" until something is added. */
  readonly optional: boolean;
  readonly isComplete: (state: AppState) => boolean;
}

/** Keeps a step index inside the list. */
export const clampStep = (index: number, count: number): number => Math.min(Math.max(index, 0), count - 1);

export type NextLabel = "Next" | "Skip" | null;

/** What the forward button says on a step. The last step has no forward button. */
export function nextLabel(steps: readonly StepDefinition[], index: number, state: AppState): NextLabel {
  const step = steps[index];
  if (!step || index === steps.length - 1) return null;
  return step.optional && !step.isComplete(state) ? "Skip" : "Next";
}

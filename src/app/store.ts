import type { PageItem } from "../core/book";
import type { FitMode } from "../core/geometry";
import { specFromPreset, type PrintSpec } from "../core/print-spec";

export interface BookMeta {
  readonly title: string;
  readonly author: string;
}

export interface LayoutOptions {
  readonly fit: FitMode;
  readonly blankBacks: boolean;
}

export interface AppState {
  readonly spec: PrintSpec;
  readonly layout: LayoutOptions;
  readonly meta: BookMeta;
  readonly cover: PageItem | null;
  readonly pages: readonly PageItem[]; // inside pages
  readonly backPage: PageItem | null;
}

export type Listener = (state: AppState, previous: AppState) => void;

export interface Store {
  get(): AppState;
  update(change: (state: AppState) => AppState): void;
  subscribe(listener: Listener): () => void;
}

export const initialState = (): AppState => ({
  spec: specFromPreset("kdp"),
  layout: { fit: "fit", blankBacks: true },
  meta: { title: "", author: "" },
  cover: null,
  pages: [],
  backPage: null,
});

/**
 * The one shared place features read from and write to. Features never call each other;
 * they update the store and react to changes.
 */
export function createStore(initial: AppState = initialState()): Store {
  let state = initial;
  const listeners = new Set<Listener>();

  return {
    get: () => state,
    update(change) {
      const previous = state;
      const next = change(previous);
      if (next === previous) return;
      state = next;
      listeners.forEach((listener) => listener(state, previous));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

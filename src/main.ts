import { mountAnnouncer } from "./app/announce";
import { createStore, type Store } from "./app/store";
import { mountExportPanel } from "./features/export";
import { mountImportPanel } from "./features/import";
import { mountPageList } from "./features/page-list";
import { mountPageSlot } from "./features/page-slot";
import { mountPreviewPanel } from "./features/preview";
import { mountSettingsPanel } from "./features/settings";
import { mountSteps, type Step } from "./features/steps";
import "./styles/main.css";

/** Mounts several features into one step and unmounts them together. */
const combine =
  (...mounts: ((container: HTMLElement, store: Store) => () => void)[]) =>
  (container: HTMLElement, store: Store) => {
    const unmounts = mounts.map((mount) => mount(container, store));
    return () => unmounts.forEach((unmount) => unmount());
  };

const STEPS: readonly Step[] = [
  {
    id: "setup",
    title: "Print setup",
    optional: false,
    isComplete: () => true, // always has valid defaults
    mount: mountSettingsPanel,
  },
  {
    id: "cover",
    title: "Cover",
    optional: true,
    isComplete: (state) => state.cover !== null,
    mount: (container, store) =>
      mountPageSlot(container, store, {
        slot: "cover",
        heading: "Add your cover page",
        description: "This is the first page of your book. Use your cover art or a title page.",
      }),
  },
  {
    id: "inside",
    title: "Inside pages",
    optional: false,
    isComplete: (state) => state.pages.length > 0,
    mount: combine(mountImportPanel, mountPageList),
  },
  {
    id: "back",
    title: "Back page",
    optional: true,
    isComplete: (state) => state.backPage !== null,
    mount: (container, store) =>
      mountPageSlot(container, store, {
        slot: "backPage",
        heading: "Add a back page (optional)",
        description: "The last page of your book, like an about-the-artist page. Skip it if you don't have one.",
      }),
  },
  {
    id: "preview",
    title: "Preview",
    optional: false,
    isComplete: () => false,
    mount: mountPreviewPanel,
  },
  {
    id: "download",
    title: "Download",
    optional: false,
    isComplete: () => false,
    mount: mountExportPanel,
  },
];

/** Wiring only: create the store and hand the steps to the guided flow. */
function start(): void {
  const main = document.querySelector<HTMLElement>("#main");
  if (!main) throw new Error('Missing <main id="main"> in index.html');

  mountAnnouncer();
  mountSteps(main, createStore(), STEPS);
}

start();

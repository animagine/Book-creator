import { mountAnnouncer } from "./app/announce";
import { createStore } from "./app/store";
import { mountExportPanel } from "./features/export";
import { mountImportPanel } from "./features/import";
import { mountPageList } from "./features/page-list";
import { mountSettingsPanel } from "./features/settings";
import "./styles/main.css";

/**
 * Wiring only: create the store and mount each feature in order. Features don't know
 * about each other, so any one can be removed or replaced here.
 */
function start(): void {
  const main = document.querySelector<HTMLElement>("#main");
  if (!main) throw new Error("Missing <main id=\"main\"> in index.html");

  mountAnnouncer();
  const store = createStore();
  mountSettingsPanel(main, store);
  mountImportPanel(main, store);
  mountPageList(main, store);
  mountExportPanel(main, store);
}

start();

import { announce } from "../../app/announce";
import { el } from "../../app/dom";
import { STEP_ENTER, STEP_LEAVE } from "../../app/step-events";
import type { AppState, Store } from "../../app/store";
import { printedSequence, type PrintedPage } from "../../core/book";
import { clampTurned, describeSpread, leavesOf, leavesToLoad, textureLongEdge, textureSize, type Leaf } from "../../core/spreads";
import { rasterizePage } from "../../lib/raster";
import type { BookScene } from "./book-scene";

const SWIPE_THRESHOLD_PX = 40;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A running preview. Created when the step opens, thrown away (GPU memory included) when it closes. */
interface Session {
  readonly scene: BookScene;
  readonly leaves: Leaf[];
  readonly state: AppState;
  readonly loaded: Set<number>;
  readonly observer: ResizeObserver;
  cancelled: boolean;
}

/** "Preview" step: a 3D book you can page through. three.js loads only when this step opens. */
export function mountPreviewPanel(container: HTMLElement, store: Store): () => void {
  const stage = el("div", {
    class: "preview-stage",
    tabindex: "0",
    role: "group",
    "aria-label": "Book preview. Use the left and right arrow keys to turn pages.",
  });
  const status = el("p", { class: "preview-status", "aria-live": "polite" });
  // Secondary style on purpose: the step's own "Next" stays the one primary button on screen.
  const prev = el("button", { type: "button", class: "button" }, ["‹ Previous page"]);
  const next = el("button", { type: "button", class: "button" }, ["Next page ›"]);
  const message = el("p", { class: "preview-message" });

  const section = el("section", { class: "panel", "aria-labelledby": "preview-heading" }, [
    el("h2", { id: "preview-heading", tabindex: "-1" }, ["Preview your book"]),
    el("p", { class: "lead" }, ["Page through your book as it will look after printing and trimming."]),
    stage,
    el("div", { class: "preview-controls" }, [prev, status, next]),
    message,
    el("p", { class: "hint preview-hint" }, ["Tip: tap or swipe the book, or use the arrow keys."]),
  ]);

  let session: Session | null = null;
  let turned = 0;
  let startToken = 0; // bumps on every start/stop so a slow start can tell it's been superseded

  function updateControls(): void {
    const count = session?.leaves.length ?? 0;
    const pageCount = session ? printedSequence(session.state, session.state.layout.blankBacks).length : 0;
    prev.disabled = !session || turned <= 0;
    next.disabled = !session || turned >= count;
    status.textContent = session ? describeSpread(turned, count, pageCount) : "";
  }

  async function rasterize(s: Session, page: PrintedPage | null, pageNumber: number, total: number) {
    if (!page) return null;
    const size = textureSize(
      { width: s.state.spec.trimWidth, height: s.state.spec.trimHeight },
      textureLongEdge(stage.clientHeight || window.innerHeight, window.devicePixelRatio || 1),
    );
    return rasterizePage({
      page: page.kind === "content" ? page.page : null,
      pageNumber,
      totalPages: total,
      spec: s.state.spec,
      layout: s.state.layout,
      canvasSize: size,
    });
  }

  /** Loads textures near the open spread and frees the ones far away. */
  async function syncTextures(s: Session): Promise<void> {
    const total = s.leaves.length * 2;
    const keep = new Set(leavesToLoad(turned, s.leaves.length, 2));
    for (const index of [...s.loaded]) {
      if (keep.has(index)) continue;
      s.scene.dropTextures(index);
      s.loaded.delete(index);
    }
    for (const index of leavesToLoad(turned, s.leaves.length, 1)) {
      if (s.loaded.has(index)) continue;
      s.loaded.add(index);
      const leaf = s.leaves[index]!;
      try {
        const [front, back] = await Promise.all([
          rasterize(s, leaf.front, leaf.frontNumber, total),
          rasterize(s, leaf.back, leaf.backNumber, total),
        ]);
        if (s.cancelled) return;
        s.scene.setTextures(index, front, back);
      } catch {
        s.loaded.delete(index);
        message.textContent = "Some pages couldn't be drawn in the preview. They'll still be in your PDF.";
      }
    }
  }

  function turnTo(target: number): void {
    if (!session) return;
    const nextTurned = clampTurned(target, session.leaves.length);
    if (nextTurned === turned) return;
    turned = nextTurned;
    session.scene.turnTo(turned);
    updateControls();
    void syncTextures(session);
  }

  async function start(): Promise<void> {
    stop();
    const token = ++startToken;
    const state = store.get();
    const leaves = leavesOf(printedSequence(state, state.layout.blankBacks));
    turned = 0;
    message.textContent = "";
    if (leaves.length === 0) {
      message.textContent = "Add some pages first, then come back to preview your book.";
      stage.hidden = true;
      updateControls();
      return;
    }
    stage.hidden = false;
    status.textContent = "Loading preview…";

    // A fresh canvas each time: a canvas whose WebGL context was released can't get a new one.
    const canvas = el("canvas", { class: "preview-canvas", "aria-hidden": "true" });
    stage.replaceChildren(canvas);

    let scene: BookScene;
    try {
      const { createBookScene } = await import("./book-scene");
      scene = createBookScene({
        canvas,
        leafCount: leaves.length,
        pageAspect: state.spec.trimWidth / state.spec.trimHeight,
        reducedMotion: prefersReducedMotion(),
      });
    } catch {
      if (token !== startToken) return;
      stage.hidden = true;
      message.textContent = "Your browser can't show the 3D preview. Your PDF will still download normally.";
      status.textContent = "";
      return;
    }

    if (token !== startToken) {
      scene.dispose(); // the user left the step while three.js was loading
      return;
    }
    const observer = new ResizeObserver(() => scene.resize(stage.clientWidth, stage.clientHeight));
    observer.observe(stage);
    session = { scene, leaves, state, loaded: new Set(), observer, cancelled: false };
    scene.resize(stage.clientWidth, stage.clientHeight);
    updateControls();
    announce(`Preview ready. ${describeSpread(0, leaves.length, leaves.length * 2)}.`);
    await syncTextures(session);
  }

  /** Frees everything the preview holds on the GPU and in memory. */
  function stop(): void {
    startToken++;
    if (!session) return;
    session.cancelled = true;
    session.observer.disconnect();
    session.scene.dispose();
    session = null;
    stage.replaceChildren();
    updateControls();
  }

  // Input: buttons, arrow keys, tap on either half, and swipe.
  let pointerStartX: number | null = null;
  const onPrev = () => turnTo(turned - 1);
  const onNext = () => turnTo(turned + 1);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") turnTo(turned + 1);
    else if (event.key === "ArrowLeft") turnTo(turned - 1);
    else return;
    event.preventDefault();
  };
  const onPointerDown = (event: PointerEvent) => {
    pointerStartX = event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (pointerStartX === null) return;
    const dx = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) return turnTo(turned + (dx < 0 ? 1 : -1));
    const bounds = stage.getBoundingClientRect();
    turnTo(turned + (event.clientX > bounds.left + bounds.width / 2 ? 1 : -1));
  };
  const onEnter = () => void start();
  const onLeave = () => stop();

  prev.addEventListener("click", onPrev);
  next.addEventListener("click", onNext);
  stage.addEventListener("keydown", onKey);
  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointerup", onPointerUp);
  container.addEventListener(STEP_ENTER, onEnter);
  container.addEventListener(STEP_LEAVE, onLeave);
  container.append(section);
  updateControls();

  return () => {
    stop();
    prev.removeEventListener("click", onPrev);
    next.removeEventListener("click", onNext);
    stage.removeEventListener("keydown", onKey);
    stage.removeEventListener("pointerdown", onPointerDown);
    stage.removeEventListener("pointerup", onPointerUp);
    container.removeEventListener(STEP_ENTER, onEnter);
    container.removeEventListener(STEP_LEAVE, onLeave);
    section.remove();
  };
}

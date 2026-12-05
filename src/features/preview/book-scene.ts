/**
 * The three.js book. This file (and three.js with it) is only downloaded when the Preview
 * step is opened. It draws on demand: no frames are rendered while nothing moves.
 */
import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  Texture,
  WebGLRenderer,
} from "three";
import { pageFragmentShader, pageVertexShader } from "./page-shader";
import {
  bookOffset,
  isFinished,
  leafLift,
  leafPose,
  leafProgress,
  TURN_DURATION_MS,
  type LeafMotion,
} from "./turn-animation";

const PAGE_HEIGHT = 1; // scene units; width follows the trim aspect ratio
const STACK_GAP = 0.0015;
const SEGMENTS = 24; // enough for a smooth curl, cheap to draw
const TILT = -0.42; // radians: look at the book a little from the front
const BACKGROUND = 0xf4f6f9; // matches --color-bg

export interface BookScene {
  setTextures(leaf: number, front: HTMLCanvasElement | null, back: HTMLCanvasElement | null): void;
  dropTextures(leaf: number): void;
  turnTo(turned: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export interface BookSceneOptions {
  readonly canvas: HTMLCanvasElement;
  readonly leafCount: number;
  readonly pageAspect: number; // width / height of the trimmed page
  readonly reducedMotion: boolean;
}

interface LeafState {
  readonly mesh: Mesh;
  readonly material: ShaderMaterial;
  progress: number;
  motion: LeafMotion | null;
}

/** A plain white 1×1 texture for pages that haven't loaded yet or are blank. */
function whiteTexture(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 1, 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Soft oval shadow under the book, drawn once into a small canvas. */
function shadowTexture(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, "rgba(15,23,42,0.22)");
  gradient.addColorStop(1, "rgba(15,23,42,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

function pageTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): Texture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  return texture;
}

/** Distance at which the camera fits `width` × `height` (in scene units) with some margin. */
function fitDistance(camera: PerspectiveCamera, width: number, height: number): number {
  const vFov = (camera.fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const margin = 1.12;
  return Math.max((height * margin) / 2 / Math.tan(vFov / 2), (width * margin) / 2 / Math.tan(hFov / 2));
}

export function createBookScene(options: BookSceneOptions): BookScene {
  const { canvas, leafCount, pageAspect, reducedMotion } = options;
  const pageWidth = PAGE_HEIGHT * pageAspect;
  const duration = reducedMotion ? 0 : TURN_DURATION_MS;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const renderer = new WebGLRenderer({ canvas, antialias: pixelRatio < 2, powerPreference: "low-power" });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(BACKGROUND, 1);
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const book = new Group();
  book.rotation.x = TILT;
  scene.add(book);

  const blank = whiteTexture();
  const shadowMap = shadowTexture();
  const shadow = new Mesh(
    new PlaneGeometry(pageWidth * 2.6, PAGE_HEIGHT * 1.5),
    new MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
  );
  shadow.position.z = -0.01;
  book.add(shadow);

  // One shared geometry for every page, hinged at the spine: x runs 0..pageWidth.
  const geometry = new PlaneGeometry(pageWidth, PAGE_HEIGHT, SEGMENTS, 1);
  geometry.translate(pageWidth / 2, 0, 0);

  const leaves: LeafState[] = Array.from({ length: leafCount }, (_, index) => {
    const material = new ShaderMaterial({
      vertexShader: pageVertexShader,
      fragmentShader: pageFragmentShader,
      side: DoubleSide,
      uniforms: {
        uAngle: { value: 0 },
        uCurl: { value: 0 },
        uWidth: { value: pageWidth },
        uLift: { value: leafLift(index, leafCount, 0, STACK_GAP) },
        uFront: { value: blank },
        uBack: { value: blank },
      },
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false; // the shader moves vertices, so the default bounds are wrong
    book.add(mesh);
    return { mesh, material, progress: 0, motion: null };
  });

  let turned = 0;
  let offset = bookOffset(0, leafCount, pageWidth);
  let offsetMotion: { from: number; to: number; startedAt: number } | null = null;
  let frame = 0;

  function applyLeaf(leaf: LeafState, index: number): void {
    const pose = leafPose(leaf.progress);
    leaf.material.uniforms.uAngle!.value = pose.angle;
    leaf.material.uniforms.uCurl!.value = pose.curl;
    leaf.material.uniforms.uLift!.value = leafLift(index, leafCount, leaf.progress, STACK_GAP);
  }

  /** Only the top page of each stack and pages in motion can be seen; skip drawing the rest. */
  function updateVisibility(): void {
    leaves.forEach((leaf, index) => {
      const topOfLeft = index === turned - 1;
      const topOfRight = index === turned;
      const moving = leaf.motion !== null;
      leaf.mesh.visible = topOfLeft || topOfRight || moving || index === turned - 2 || index === turned + 1;
    });
  }

  function step(now: number): void {
    frame = 0;
    let active = false;
    leaves.forEach((leaf, index) => {
      if (!leaf.motion) return;
      leaf.progress = leafProgress(leaf.motion, now, duration);
      if (isFinished(leaf.motion, now, duration)) leaf.motion = null;
      else active = true;
      applyLeaf(leaf, index);
    });
    if (offsetMotion) {
      const t = duration <= 0 ? 1 : Math.min((now - offsetMotion.startedAt) / duration, 1);
      offset = offsetMotion.from + (offsetMotion.to - offsetMotion.from) * t * t * (3 - 2 * t);
      if (t >= 1) offsetMotion = null;
      else active = true;
    }
    book.position.x = offset;
    // Keep the shadow under whatever is visible: one page when closed, two when open.
    const closedness = Math.abs(offset) / (pageWidth / 2);
    shadow.position.x = -offset;
    shadow.scale.x = 1 - 0.45 * closedness;
    updateVisibility();
    renderer.render(scene, camera);
    if (active) frame = requestAnimationFrame(step);
  }

  /** Draws one frame, and keeps drawing only while something is moving. */
  const requestRender = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  return {
    setTextures(index, front, back) {
      const leaf = leaves[index];
      if (!leaf) return;
      this.dropTextures(index);
      leaf.material.uniforms.uFront!.value = front ? pageTexture(front, maxAnisotropy) : blank;
      leaf.material.uniforms.uBack!.value = back ? pageTexture(back, maxAnisotropy) : blank;
      requestRender();
    },

    dropTextures(index) {
      const leaf = leaves[index];
      if (!leaf) return;
      for (const key of ["uFront", "uBack"] as const) {
        const texture = leaf.material.uniforms[key]!.value as Texture;
        if (texture !== blank) texture.dispose();
        leaf.material.uniforms[key]!.value = blank;
      }
    },

    turnTo(target) {
      const next = Math.min(Math.max(target, 0), leafCount);
      const now = performance.now();
      // Leaves between the old and new position each start their own turn, so fast clicking flips several.
      leaves.forEach((leaf, index) => {
        const goal = index < next ? 1 : 0;
        if (leaf.progress === goal && !leaf.motion) return;
        if (leaf.motion?.to === goal) return;
        leaf.motion = { from: leaf.progress, to: goal, startedAt: now };
      });
      turned = next;
      offsetMotion = { from: offset, to: bookOffset(turned, leafCount, pageWidth), startedAt: now };
      requestRender();
    },

    resize(width, height) {
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const distance = fitDistance(camera, pageWidth * 2, PAGE_HEIGHT * 1.15);
      camera.position.set(0, -Math.sin(-TILT) * 0.15, distance);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      requestRender();
    },

    dispose() {
      if (frame) cancelAnimationFrame(frame);
      leaves.forEach((_, index) => this.dropTextures(index));
      leaves.forEach((leaf) => leaf.material.dispose());
      geometry.dispose();
      shadow.geometry.dispose();
      (shadow.material as MeshBasicMaterial).dispose();
      shadowMap.dispose();
      blank.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // hand the GPU memory back right away
    },
  };
}

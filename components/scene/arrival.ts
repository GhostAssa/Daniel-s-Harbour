// Shared, mutable state for the arrival scene. ArrivalDirector updates it once per frame
// (before anything draws); ParticleField and NeuralNet only read it.
import { Vector2, Vector3 } from "three";
import { buildNetwork, type Network } from "@/lib/network";
import type { TextSample } from "./sampleText";

export type PixelRect = { x: number; y: number; width: number; height: number };

/** The SVG fallback's viewBox, so the 3D network fits its box exactly like the drawing does. */
export const NETWORK_VIEW = { width: 2.16, height: 1.44 };

/** Timeline, in seconds of scene time (which stops while motion is paused). */
export const TIMING = {
  /** Settle anyway if the pointer never moves. */
  autoSettle: 2.5,
  /** Particles travel from drift to the network. Per-particle delays spread inside this. */
  settle: 2.6,
  /** Edges start drawing this long after the settle begins. */
  drawDelay: 1.3,
  draw: 1.8,
  /** Average gap between signals once the network is drawn; shorter while the cursor is over it. */
  pulseEvery: 1.0,
  pulseEveryNearCursor: 0.55,
  /** "Daniel Rotimi" starts assembling this long after the settle begins, while the edges draw. */
  nameDelay: 2.4,
  name: 2.4,
  /** The particle name fades as the crisp DOM heading fades in over it. */
  nameFade: 0.9,
};

/** Share of particles that write the name instead of settling into the network. */
export const NAME_SHARE = 0.3;

/** The one network every arrival component draws. Same seed as the static ink SVG. */
export const arrivalNetwork: Network = buildNetwork();

export type ArrivalState = {
  network: Network;
  /** Scene clock in seconds. */
  time: number;
  /** When the settle began, or null while particles still drift. */
  settleAt: number | null;

  /** Inputs written by DOM listeners, in CSS px relative to the canvas. */
  networkBox: PixelRect | null;
  pointer: { x: number; y: number } | null;
  pointerMovedAt: number;

  /** Derived each frame by ArrivalDirector. */
  settle: number;
  draw: number;
  /** 0..1, eases up while the pointer moves and fades when it rests. */
  pointerActive: number;
  pointerWorld: Vector3;
  networkCenter: Vector3;
  /** World units per network layout unit. */
  networkScale: number;
  /** Half the canvas size in CSS px, for screen-space line widths. */
  halfResolution: Vector2;

  /** Name assembly: targets sampled from the DOM heading, bumped version when they change. */
  text: TextSample | null;
  textVersion: number;
  name: number;
  nameFade: number;
  named: boolean;
  /** Called once when the particle name is complete, so the DOM heading can take over. */
  onNamed: (() => void) | null;
  /** x: world units per CSS px, y and z: half the canvas size in CSS px. */
  pixelToWorld: Vector3;
};

export function createArrivalState(): ArrivalState {
  return {
    network: arrivalNetwork,
    time: 0,
    settleAt: null,
    networkBox: null,
    pointer: null,
    pointerMovedAt: -Infinity,
    settle: 0,
    draw: 0,
    pointerActive: 0,
    pointerWorld: new Vector3(0, 0, 100),
    networkCenter: new Vector3(),
    networkScale: 1,
    halfResolution: new Vector2(1, 1),
    text: null,
    textVersion: 0,
    name: 0,
    nameFade: 0,
    named: false,
    onNamed: null,
    pixelToWorld: new Vector3(1, 1, 1),
  };
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** How long after the last pointer move the cursor still counts as present, in seconds. */
const POINTER_LINGER = 1.5;

type FrameSize = { width: number; height: number };

/**
 * Advances the scene clock and turns DOM inputs into derived values. Called once per frame,
 * before anything draws. `size` is the canvas in CSS px; `viewport` is the visible area at z = 0 in world units.
 */
export function advanceArrival(scene: ArrivalState, delta: number, size: FrameSize, viewport: FrameSize) {
  // Clamp so a paused or backgrounded tab resumes where it left off instead of jumping.
  const step = Math.min(delta, 0.1);
  scene.time += step;

  // Particles settle on the first pointer movement, or after a short wait if there is none.
  if (scene.settleAt === null && (scene.pointerMovedAt > -Infinity || scene.time >= TIMING.autoSettle)) {
    scene.settleAt = scene.time;
  }
  if (scene.settleAt !== null) {
    const since = scene.time - scene.settleAt;
    scene.settle = clamp01(since / TIMING.settle);
    scene.draw = clamp01((since - TIMING.drawDelay) / TIMING.draw);
    scene.name = clamp01((since - TIMING.nameDelay) / TIMING.name);
    scene.nameFade = clamp01((since - TIMING.nameDelay - TIMING.name - 0.1) / TIMING.nameFade);
    if (scene.name >= 1 && !scene.named) {
      scene.named = true;
      scene.onNamed?.();
    }
  }

  // CSS px (relative to the canvas) to world units on the z = 0 plane.
  const worldPerPixel = viewport.width / size.width;
  const toWorldX = (x: number) => (x - size.width / 2) * worldPerPixel;
  const toWorldY = (y: number) => -(y - size.height / 2) * worldPerPixel;

  const box = scene.networkBox;
  if (box && box.width > 0 && box.height > 0) {
    scene.networkCenter.set(toWorldX(box.x + box.width / 2), toWorldY(box.y + box.height / 2), 0);
    // Same "meet" fit as the SVG's viewBox, so the live network lands on the drawing's position.
    const fit = Math.min(box.width / NETWORK_VIEW.width, box.height / NETWORK_VIEW.height);
    scene.networkScale = fit * worldPerPixel;
  } else {
    scene.networkCenter.set(0, 0, 0);
    scene.networkScale = Math.min(viewport.width / NETWORK_VIEW.width, viewport.height / NETWORK_VIEW.height) * 0.8;
  }

  const present = scene.pointer !== null && performance.now() / 1000 - scene.pointerMovedAt < POINTER_LINGER;
  scene.pointerActive += ((present ? 1 : 0) - scene.pointerActive) * (1 - Math.exp(-step * 4));
  if (scene.pointer) {
    scene.pointerWorld.set(toWorldX(scene.pointer.x), toWorldY(scene.pointer.y), 0);
  }

  scene.halfResolution.set(size.width / 2, size.height / 2);
  scene.pixelToWorld.set(worldPerPixel, size.width / 2, size.height / 2);
}

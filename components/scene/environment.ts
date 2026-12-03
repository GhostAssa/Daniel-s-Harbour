// Browser-only helpers for the 3D scenes. Never import from a server component.
import { Color } from "three";

/** Reads a colour token from styles/tokens.css, so shaders never hold their own hex values. */
export function tokenColor(name: `--${string}`): Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return new Color(value);
}

/** Phones and machines with four or fewer cores get half the particles and a lower pixel ratio. */
export function isLowPower(): boolean {
  const narrow = window.matchMedia("(max-width: 767px)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  return narrow || cores <= 4;
}

let webglSupport: boolean | undefined;

export function hasWebGL(): boolean {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

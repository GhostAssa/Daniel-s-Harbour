// Samples points inside a heading's rendered glyphs, so particles can assemble into the exact
// shape and position of the real DOM text before it fades in over them.
import { createRandom } from "@/lib/noise";

export type TextSample = {
  /** x, y pairs in CSS px relative to `frame`. */
  points: Float32Array;
  /** 0..1 per point: how far along the line it sits, so the name assembles left to right. */
  progress: Float32Array;
};

type Rect = { left: number; top: number; right: number; bottom: number };

/** Every word's box, measured from the live layout so wrapping and letter-spacing are already applied. */
function wordBoxes(heading: HTMLElement) {
  const boxes: { word: string; rect: DOMRect }[] = [];
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    for (const match of text.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      boxes.push({ word: match[0], rect: range.getBoundingClientRect() });
    }
  }
  return boxes;
}

export function sampleHeading(heading: HTMLElement, frame: DOMRect, count: number, seed = 31): TextSample | null {
  const boxes = wordBoxes(heading);
  if (!boxes.length || count <= 0) return null;

  const bounds = boxes.reduce<Rect>(
    (all, { rect }) => ({
      left: Math.min(all.left, rect.left),
      top: Math.min(all.top, rect.top),
      right: Math.max(all.right, rect.right),
      bottom: Math.max(all.bottom, rect.bottom),
    }),
    { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
  );

  const pad = 8;
  const width = Math.ceil(bounds.right - bounds.left) + pad * 2;
  const height = Math.ceil(bounds.bottom - bounds.top) + pad * 2;
  if (width <= pad * 2 || height <= pad * 2) return null;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  const style = getComputedStyle(heading);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if (style.letterSpacing !== "normal") context.letterSpacing = style.letterSpacing;
  context.textBaseline = "alphabetic";

  for (const { word, rect } of boxes) {
    // A range's box starts at the font's ascent above the baseline.
    const ascent = context.measureText(word).fontBoundingBoxAscent;
    context.fillText(word, rect.left - bounds.left + pad, rect.top - bounds.top + pad + ascent);
  }

  const pixels = context.getImageData(0, 0, width, height).data;
  const inked: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > 140) inked.push(x, y);
    }
  }
  if (!inked.length) return null;

  const random = createRandom(seed);
  const points = new Float32Array(count * 2);
  const progress = new Float32Array(count);
  const originX = bounds.left - frame.left - pad;
  const originY = bounds.top - frame.top - pad;
  const pixelCount = inked.length / 2;

  for (let i = 0; i < count; i++) {
    const pick = Math.floor(random() * pixelCount) * 2;
    const x = inked[pick] + random();
    const y = inked[pick + 1] + random();
    points[i * 2] = originX + x;
    points[i * 2 + 1] = originY + y;
    progress[i] = (x - pad) / Math.max(1, width - pad * 2);
  }

  return { points, progress };
}

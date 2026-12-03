// The neural network the visitor arrives into. One seeded layout feeds both the static ink SVG
// and the 3D scene, so the fallback and the live version show the same drawing.
import { createRandom, wobblyLine, type Point } from "./noise";

export const NETWORK_SEED = 1709;

/** Nodes per layer: Input, Hidden, Deeper, Output (the four sections of the descent). */
export const LAYER_SIZES: readonly number[] = [5, 8, 7, 3];

/** Layout space: x in [-1, 1], y in [-HALF_HEIGHT, HALF_HEIGHT]. */
export const HALF_HEIGHT = 0.62;

export type NetworkNode = Point & {
  id: number;
  layer: number;
  /** Ink dot radius multiplier, around 1. */
  size: number;
};

export type NetworkEdge = {
  id: number;
  from: number;
  to: number;
  /** Stroke weight multiplier, around 1. */
  weight: number;
  points: Point[];
};

export type Network = {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
};

export function buildNetwork(seed = NETWORK_SEED, segments = 24): Network {
  const random = createRandom(seed);
  const nodes: NetworkNode[] = [];
  const layers: number[][] = [];

  LAYER_SIZES.forEach((count, layer) => {
    const x = -1 + (2 * layer) / (LAYER_SIZES.length - 1);
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : -1 + (2 * i) / (count - 1);
      const height = HALF_HEIGHT * (0.45 + 0.55 * (count / Math.max(...LAYER_SIZES)));
      const node: NetworkNode = {
        id: nodes.length,
        layer,
        x: x + (random() - 0.5) * 0.07,
        y: spread * height + (random() - 0.5) * 0.06,
        z: (random() - 0.5) * 0.3,
        size: 0.7 + random() * 0.65,
      };
      ids.push(node.id);
      nodes.push(node);
    }
    layers.push(ids);
  });

  // Sparse, not fully connected: a sketch, not a diagram. Every node keeps at least one edge in and out.
  const pairs: [number, number][] = [];
  for (let layer = 0; layer < layers.length - 1; layer++) {
    const current = layers[layer];
    const next = layers[layer + 1];
    const kept = new Set<string>();
    for (const from of current) {
      for (const to of next) {
        if (random() < 0.48) kept.add(`${from}-${to}`);
      }
    }
    for (const from of current) {
      if (!next.some((to) => kept.has(`${from}-${to}`))) {
        kept.add(`${from}-${next[Math.floor(random() * next.length)]}`);
      }
    }
    for (const to of next) {
      if (!current.some((from) => kept.has(`${from}-${to}`))) {
        kept.add(`${current[Math.floor(random() * current.length)]}-${to}`);
      }
    }
    for (const from of current) {
      for (const to of next) {
        if (kept.has(`${from}-${to}`)) pairs.push([from, to]);
      }
    }
  }

  const edges: NetworkEdge[] = pairs.map(([from, to], id) => ({
    id,
    from,
    to,
    weight: 0.65 + random() * 0.7,
    points: wobblyLine(nodes[from], nodes[to], seed + id * 31, segments),
  }));

  return { nodes, edges };
}

import { buildNetwork } from "@/lib/network";
import styles from "./InkNetwork.module.css";

// Static ink drawing of the arrival network. Shown when motion is reduced, WebGL is unavailable,
// or JavaScript never runs. Built from the same seeded layout as the 3D NeuralNet.
const network = buildNetwork();

const round = (value: number) => Math.round(value * 10000) / 10000;

// SVG y points down; the 3D scene's y points up. Flip so both drawings match.
const pathFor = (points: { x: number; y: number }[]) =>
  points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(-p.y)}`).join("");

type InkNetworkProps = {
  className?: string;
};

export function InkNetwork({ className }: InkNetworkProps) {
  return (
    <svg
      className={[styles.svg, className].filter(Boolean).join(" ")}
      viewBox="-1.08 -0.72 2.16 1.44"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="An ink sketch of a four-layer neural network"
    >
      <g className={styles.edges}>
        {network.edges.map((edge) => (
          <path
            key={edge.id}
            d={pathFor(edge.points)}
            style={{ strokeWidth: `${round(0.6 + edge.weight * 0.55)}px` }}
          />
        ))}
      </g>
      <g className={styles.nodes}>
        {network.nodes.map((node) => (
          <circle key={node.id} cx={round(node.x)} cy={round(-node.y)} r={round(0.013 * node.size)} />
        ))}
      </g>
    </svg>
  );
}

"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  LineBasicMaterial,
  PointsMaterial,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import type { Network } from "@/lib/network";
import { createRandom } from "@/lib/noise";
import { arrivalNetwork, TIMING, type ArrivalState } from "./arrival";
import { tokenColor } from "./environment";
import { bend, networkUniforms, revealForLayer } from "./glsl";

type NeuralNetProps = {
  arrival: RefObject<ArrivalState | null>;
  /** Set when a shader failed to compile: draw plain ink lines instead. */
  basic: boolean;
};

/* ----------------------------------------------------------------------------------------------
 * Edges: screen-space ribbons, so a stroke is the same width at any pixel ratio and can taper
 * like a pen. Each vertex knows its neighbours, its side of the stroke and how far along it is.
 * -------------------------------------------------------------------------------------------- */

const edgeVertexShader = /* glsl */ `
${networkUniforms}
${bend}
${revealForLayer}

uniform vec2 uHalfResolution;
uniform float uWidth;

attribute vec3 aPrev;
attribute vec3 aNext;
attribute float aSide;
attribute float aT;
attribute vec3 aEdge;   // x: weight, y: source layer, z: seed
attribute vec2 aPulse;  // x: start time, y: duration

varying float vT;
varying float vSide;
varying float vHalfWidth;
varying float vHalfExtent;
varying float vReveal;
varying float vHead;
varying float vSeed;

vec4 project(vec3 layoutPoint) {
  return projectionMatrix * modelViewMatrix * vec4(bend(toWorld(layoutPoint)), 1.0);
}

void main() {
  vec4 clip = project(position);
  vec4 prevClip = project(aPrev);
  vec4 nextClip = project(aNext);

  vec2 prevScreen = prevClip.xy / prevClip.w * uHalfResolution;
  vec2 nextScreen = nextClip.xy / nextClip.w * uHalfResolution;
  vec2 direction = normalize(nextScreen - prevScreen + vec2(1e-5, 0.0));
  vec2 normal = vec2(-direction.y, direction.x);

  vHead = (uTime - aPulse.x) / max(aPulse.y, 0.001);
  float behind = vHead - aT;
  float pulse = (vHead > -0.1 && vHead < 1.3)
    ? (behind >= 0.0 ? exp(-behind * 7.0) : exp(behind * 30.0)) * (1.0 - smoothstep(1.0, 1.3, vHead))
    : 0.0;

  // Pen pressure: lighter where the stroke starts and lifts off.
  float pressure = mix(0.55, 1.0, sin(3.14159 * aT));
  vHalfWidth = 0.5 * (uWidth * aEdge.x * pressure + pulse * 1.4);
  vHalfExtent = vHalfWidth + 0.75; // room for antialiasing

  clip.xy += normal * aSide * vHalfExtent / uHalfResolution * clip.w;
  gl_Position = clip;

  vT = aT;
  vSide = aSide;
  vReveal = revealForLayer(aEdge.y);
  vSeed = aEdge.z;
}
`;

const edgeFragmentShader = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uSignal;

varying float vT;
varying float vSide;
varying float vHalfWidth;
varying float vHalfExtent;
varying float vReveal;
varying float vHead;
varying float vSeed;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  // Strokes draw in from their source node.
  if (vT > vReveal) discard;

  float across = abs(vSide) * vHalfExtent;
  float coverage = clamp(vHalfWidth + 0.5 - across, 0.0, 1.0);

  // Graphite skips a little along the stroke.
  float grain = 0.72 + 0.28 * hash(floor(vT * 90.0) + vSeed * 311.0);

  float behind = vHead - vT;
  float pulse = (vHead > -0.1 && vHead < 1.3)
    ? (behind >= 0.0 ? exp(-behind * 7.0) : exp(behind * 30.0)) * (1.0 - smoothstep(1.0, 1.3, vHead))
    : 0.0;

  vec3 color = mix(uInk, uSignal, pulse);
  float alpha = coverage * mix(0.5 * grain, 1.0, pulse);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

function buildEdgeGeometry(network: Network) {
  const pointsPerEdge = network.edges[0]?.points.length ?? 0;
  const vertexCount = network.edges.length * pointsPerEdge * 2;
  const position = new Float32Array(vertexCount * 3);
  const prev = new Float32Array(vertexCount * 3);
  const next = new Float32Array(vertexCount * 3);
  const side = new Float32Array(vertexCount);
  const t = new Float32Array(vertexCount);
  const edgeData = new Float32Array(vertexCount * 3);
  const pulse = new Float32Array(vertexCount * 2).fill(-100);
  const index: number[] = [];
  const random = createRandom(97);

  let v = 0;
  for (const edge of network.edges) {
    const layer = network.nodes[edge.from].layer;
    const seed = random();
    const first = v;
    edge.points.forEach((point, i) => {
      const before = edge.points[Math.max(0, i - 1)];
      const after = edge.points[Math.min(edge.points.length - 1, i + 1)];
      for (const s of [-1, 1]) {
        position.set([point.x, point.y, point.z], v * 3);
        prev.set([before.x, before.y, before.z], v * 3);
        next.set([after.x, after.y, after.z], v * 3);
        side[v] = s;
        t[v] = i / (edge.points.length - 1);
        edgeData.set([edge.weight, layer, seed], v * 3);
        pulse[v * 2 + 1] = 1;
        v++;
      }
    });
    for (let i = 0; i < edge.points.length - 1; i++) {
      const a = first + i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aPrev", new BufferAttribute(prev, 3));
  geometry.setAttribute("aNext", new BufferAttribute(next, 3));
  geometry.setAttribute("aSide", new BufferAttribute(side, 1));
  geometry.setAttribute("aT", new BufferAttribute(t, 1));
  geometry.setAttribute("aEdge", new BufferAttribute(edgeData, 3));
  geometry.setAttribute("aPulse", new BufferAttribute(pulse, 2));
  geometry.setIndex(index);
  return { geometry, verticesPerEdge: pointsPerEdge * 2 };
}

/* ----------------------------------------------------------------------------------------------
 * Nodes: ink dots with slightly irregular rims. They flash --signal when a pulse arrives.
 * -------------------------------------------------------------------------------------------- */

const nodeVertexShader = /* glsl */ `
${networkUniforms}
${bend}
${revealForLayer}

uniform float uPixelRatio;

attribute float aSize;
attribute float aLayer;
attribute float aHit;
attribute float aSeed;

varying float vFlash;
varying float vSeed;

void main() {
  vec3 world = bend(toWorld(position));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);

  float appear = smoothstep(0.0, 0.35, revealForLayer(aLayer));
  vFlash = uTime >= aHit ? exp(-(uTime - aHit) * 2.5) : 0.0;
  gl_PointSize = (aSize * 8.5 * appear + vFlash * 3.0) * uPixelRatio;
  vSeed = aSeed;
}
`;

const nodeFragmentShader = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uSignal;

varying float vFlash;
varying float vSeed;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float angle = atan(c.y, c.x);
  float rim = 0.42 + 0.035 * sin(angle * 3.0 + vSeed * 6.28) + 0.02 * sin(angle * 7.0 + vSeed * 12.0);
  float alpha = 1.0 - smoothstep(rim - 0.06, rim, length(c));
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(mix(uInk, uSignal, vFlash), alpha * 0.92);
  #include <colorspace_fragment>
}
`;

function buildNodeGeometry(network: Network) {
  const count = network.nodes.length;
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const layer = new Float32Array(count);
  const hit = new Float32Array(count).fill(-100);
  const seed = new Float32Array(count);
  const random = createRandom(53);

  network.nodes.forEach((node, i) => {
    position.set([node.x, node.y, node.z], i * 3);
    size[i] = node.size;
    layer[i] = node.layer;
    seed[i] = random();
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aSize", new BufferAttribute(size, 1));
  geometry.setAttribute("aLayer", new BufferAttribute(layer, 1));
  geometry.setAttribute("aHit", new BufferAttribute(hit, 1));
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
  return geometry;
}

/** Plain line segments for the shader-error fallback. */
function buildBasicLines(network: Network) {
  const segments: number[] = [];
  for (const edge of network.edges) {
    for (let i = 0; i < edge.points.length - 1; i++) {
      const a = edge.points[i];
      const b = edge.points[i + 1];
      segments.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(segments), 3));
  return geometry;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// The settled network: wobbling ink edges, inked nodes, and --signal pulses running input to output.
export function NeuralNet({ arrival, basic }: NeuralNetProps) {
  const basicRef = useRef<Group>(null);
  const schedule = useRef({ nextPulseAt: 0, random: createRandom(4242) });

  const network = arrivalNetwork;

  const edges = useMemo(() => buildEdgeGeometry(network), [network]);
  const nodes = useMemo(() => buildNodeGeometry(network), [network]);
  const lines = useMemo(() => buildBasicLines(network), [network]);

  // Outgoing edges per node, for routing pulses forward through the layers.
  const outgoing = useMemo(() => {
    const map = new Map<number, number[]>();
    network.edges.forEach((edge) => map.set(edge.from, [...(map.get(edge.from) ?? []), edge.id]));
    return map;
  }, [network]);

  const materials = useMemo(() => {
    const ink = tokenColor("--ink");
    const signal = tokenColor("--signal");
    const shared = {
      uTime: { value: 0 },
      uDraw: { value: 0 },
      uNetworkCenter: { value: new Vector3() },
      uNetworkScale: { value: 1 },
      uPointer: { value: new Vector3(0, 0, 100) },
      uPointerActive: { value: 0 },
      uInk: { value: ink },
      uSignal: { value: signal },
    };
    return {
      edge: new ShaderMaterial({
        vertexShader: edgeVertexShader,
        fragmentShader: edgeFragmentShader,
        transparent: true,
        depthWrite: false,
        // Ribbon triangles wind either way depending on stroke direction.
        side: DoubleSide,
        uniforms: { ...shared, uHalfResolution: { value: new Vector2(1, 1) }, uWidth: { value: 1.15 } },
      }),
      node: new ShaderMaterial({
        vertexShader: nodeVertexShader,
        fragmentShader: nodeFragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: { ...shared, uPixelRatio: { value: 1 } },
      }),
      basicLine: new LineBasicMaterial({ color: ink, transparent: true, opacity: 0.6 }),
      basicNode: new PointsMaterial({ color: ink, size: 6, sizeAttenuation: false }),
    };
  }, []);

  useEffect(
    () => () => {
      edges.geometry.dispose();
      nodes.dispose();
      lines.dispose();
    },
    [edges, nodes, lines],
  );
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);

  useFrame((state) => {
    const scene = arrival.current;
    if (!scene) return;

    if (basic) {
      const group = basicRef.current;
      if (group) {
        group.position.copy(scene.networkCenter);
        group.scale.setScalar(scene.networkScale);
        group.visible = scene.draw > 0;
      }
      return;
    }

    // Uniform objects are shared between the edge and node materials, so one write updates both.
    const uniforms = materials.edge.uniforms;
    uniforms.uTime.value = scene.time;
    uniforms.uDraw.value = scene.draw;
    uniforms.uNetworkCenter.value.copy(scene.networkCenter);
    uniforms.uNetworkScale.value = scene.networkScale;
    uniforms.uPointer.value.copy(scene.pointerWorld);
    uniforms.uPointerActive.value = scene.pointerActive;
    uniforms.uHalfResolution.value.copy(scene.halfResolution);
    materials.node.uniforms.uPixelRatio.value = state.gl.getPixelRatio();

    // Signals: roughly one a second once the network is drawn, more often while the cursor is over it.
    const plan = schedule.current;
    if (scene.draw < 1 || scene.time < plan.nextPulseAt) return;

    const nearCursor = scene.pointerActive > 0.5;
    const gap = nearCursor ? TIMING.pulseEveryNearCursor : TIMING.pulseEvery;
    plan.nextPulseAt = scene.time + gap * (0.75 + plan.random() * 0.5);

    const inputs = network.nodes.filter((node) => node.layer === 0);
    let node = inputs[Math.floor(plan.random() * inputs.length)].id;
    let start = scene.time;
    const pulseAttribute = edges.geometry.getAttribute("aPulse") as BufferAttribute;
    const hitAttribute = nodes.getAttribute("aHit") as BufferAttribute;
    const middle = new Vector3();

    for (;;) {
      const choices = outgoing.get(node);
      if (!choices?.length) break;
      const edge = network.edges[choices[Math.floor(plan.random() * choices.length)]];
      const mid = edge.points[Math.floor(edge.points.length / 2)];

      // Faster along edges that pass near the cursor.
      middle.set(mid.x, mid.y, mid.z).multiplyScalar(scene.networkScale).add(scene.networkCenter);
      const distance = middle.distanceTo(scene.pointerWorld);
      const duration = 0.42 + 0.32 * (1 - scene.pointerActive * (1 - smoothstep(0, 0.9, distance)));

      for (let i = 0; i < edges.verticesPerEdge; i++) {
        pulseAttribute.setXY(edge.id * edges.verticesPerEdge + i, start, duration);
      }
      start += duration;
      hitAttribute.setX(edge.to, start);
      node = edge.to;
    }
    pulseAttribute.needsUpdate = true;
    hitAttribute.needsUpdate = true;
  });

  if (basic) {
    return (
      <group ref={basicRef} visible={false}>
        <lineSegments geometry={lines} material={materials.basicLine} />
        <points geometry={nodes} material={materials.basicNode} />
      </group>
    );
  }

  return (
    <>
      <mesh geometry={edges.geometry} material={materials.edge} frustumCulled={false} renderOrder={0} />
      <points geometry={nodes} material={materials.node} frustumCulled={false} renderOrder={2} />
    </>
  );
}

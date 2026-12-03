"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  PointsMaterial,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Points,
} from "three";
import type { Network } from "@/lib/network";
import { createRandom, type Random } from "@/lib/noise";
import { arrivalNetwork, NAME_SHARE, type ArrivalState } from "./arrival";
import { tokenColor } from "./environment";
import { curlNoise, networkUniforms } from "./glsl";

type ParticleFieldProps = {
  arrival: RefObject<ArrivalState | null>;
  count: number;
  /** Set when a shader failed to compile: draw plain ink points instead. */
  basic: boolean;
  seed?: number;
};

const vertexShader = /* glsl */ `
${curlNoise}
${networkUniforms}

uniform float uSettle;
uniform float uName;        // 0..1 name assembly
uniform float uNameFade;    // 0..1 particle name giving way to the DOM heading
uniform vec3 uPixelToWorld; // x: world per CSS px, y and z: half canvas size in CSS px
uniform float uPixelRatio;
uniform vec2 uHalf;     // half the visible width and height at z = 0, in world units

attribute vec3 aHome;   // drift start, x and y normalised to [-1, 1]
attribute vec3 aTarget; // place on the network, in layout space
attribute vec3 aGrain;  // x: point size in CSS px, y: ink density, z: settle delay (0..0.4)
attribute vec3 aText;   // x, y: place in the name in CSS px, z: 1 if this particle writes the name

varying float vInk;
varying float vCursor;

void main() {
  float writes = aText.z;
  vec3 letter = vec3((aText.x - uPixelToWorld.y) * uPixelToWorld.x, -(aText.y - uPixelToWorld.z) * uPixelToWorld.x, 0.0);
  vec3 target = mix(toWorld(aTarget), letter, writes);

  // Settle: each particle leaves the drift at its own moment and eases in without overshoot.
  // Name particles keep drifting until the network is drawn, then write the name left to right.
  float progress = mix(uSettle, uName, writes);
  float k = clamp((progress - aGrain.z) / 0.6, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 3.0);

  vec3 p = target;
  if (k < 1.0) {
    vec3 home = vec3(aHome.xy * uHalf, aHome.z);
    // Two octaves of curl noise: a slow current, then a finer eddy sampled where the current left it.
    vec3 drift = home + curlNoise(home * 0.32 + vec3(0.0, 0.0, uTime * 0.045)) * 0.42;
    drift += curlNoise(drift * 0.85 + vec3(uTime * 0.03, 0.0, 0.0)) * 0.1;
    p = mix(drift, target, k);
  }

  // Settled graphite still breathes a little.
  p += vec3(sin(uTime * 0.6 + aGrain.z * 40.0), cos(uTime * 0.5 + aGrain.z * 31.0), 0.0) * 0.004 * k * (1.0 - writes);

  // Cursor influence: dust moves aside and takes a trace of --signal.
  vec2 d = p.xy - uPointer.xy;
  float r2 = dot(d, d);
  vCursor = exp(-r2 / 0.09) * uPointerActive;
  p.xy += d * inversesqrt(r2 + 1e-4) * vCursor * 0.07;

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = aGrain.x * uPixelRatio * (6.0 / -mvPosition.z);
  vInk = aGrain.y * (1.0 - uNameFade * writes) * mix(1.0, 1.15, writes);
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uSignal;
varying float vInk;
varying float vCursor;

void main() {
  // A soft graphite dot rather than a hard disc.
  float d = length(gl_PointCoord - 0.5);
  float alpha = smoothstep(0.5, 0.15, d) * vInk;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(mix(uInk, uSignal, vCursor * 0.7), alpha);
  #include <colorspace_fragment>
}
`;

/** A point on an edge, chosen in proportion to edge length so long edges get as much graphite as short ones. */
function edgeSampler(network: Network) {
  const lengths = network.edges.map((edge) => {
    let total = 0;
    for (let i = 1; i < edge.points.length; i++) {
      const a = edge.points[i - 1];
      const b = edge.points[i];
      total += Math.hypot(b.x - a.x, b.y - a.y);
    }
    return total;
  });
  const sum = lengths.reduce((a, b) => a + b, 0);

  return (random: Random): [number, number, number] => {
    let pick = random() * sum;
    let index = 0;
    while (pick > lengths[index] && index < lengths.length - 1) pick -= lengths[index++];
    const points = network.edges[index].points;
    const along = random() * (points.length - 1);
    const i = Math.floor(along);
    const f = along - i;
    const a = points[i];
    const b = points[Math.min(i + 1, points.length - 1)];
    const jitter = (random() - 0.5) * 0.012;
    return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f + jitter, a.z + (b.z - a.z) * f];
  };
}

function buildGeometry(count: number, seed: number, network: Network) {
  const random = createRandom(seed);
  const sampleEdge = edgeSampler(network);
  const home = new Float32Array(count * 3);
  const target = new Float32Array(count * 3);
  const grain = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    home.set([random() * 2 - 1, random() * 2 - 1, -1.6 + random() * 2.4], i * 3);

    let point: [number, number, number];
    if (random() < 0.2) {
      // Gather around a node, denser near its centre.
      const node = network.nodes[Math.floor(random() * network.nodes.length)];
      const angle = random() * Math.PI * 2;
      const radius = random() ** 2 * 0.03 * node.size;
      point = [node.x + Math.cos(angle) * radius, node.y + Math.sin(angle) * radius, node.z];
    } else {
      point = sampleEdge(random);
    }
    target.set(point, i * 3);

    // Mostly fine graphite with the odd heavier fleck. Input-side particles land first.
    const delay = ((point[0] + 1) / 2) * 0.25 + random() * 0.15;
    grain.set([1.1 + random() ** 3 * 2.2, 0.34 + random() * 0.5, delay], i * 3);
  }

  const geometry = new BufferGeometry();
  // `position` is only read by the basic fallback material (scaled by the object); the shader uses aHome.
  geometry.setAttribute("position", new BufferAttribute(home, 3));
  geometry.setAttribute("aHome", new BufferAttribute(home, 3));
  geometry.setAttribute("aTarget", new BufferAttribute(target, 3));
  geometry.setAttribute("aGrain", new BufferAttribute(grain, 3));
  // Filled in once the heading has been sampled; until then every particle belongs to the network.
  geometry.setAttribute("aText", new BufferAttribute(new Float32Array(count * 3), 3));
  return geometry;
}

/** The last NAME_SHARE of the particles write the name; their delays follow the line left to right. */
function writeNameTargets(geometry: BufferGeometry, text: ArrivalState["text"]) {
  const textAttribute = geometry.getAttribute("aText") as BufferAttribute;
  const grainAttribute = geometry.getAttribute("aGrain") as BufferAttribute;
  const count = textAttribute.count;
  const writers = text ? Math.min(text.progress.length, Math.round(count * NAME_SHARE)) : 0;
  const first = count - writers;
  const random = createRandom(73);

  for (let i = 0; i < count; i++) {
    if (text && i >= first) {
      const j = i - first;
      textAttribute.setXYZ(i, text.points[j * 2], text.points[j * 2 + 1], 1);
      grainAttribute.setZ(i, text.progress[j] * 0.3 + random() * 0.1);
    } else {
      textAttribute.setZ(i, 0);
    }
  }
  textAttribute.needsUpdate = true;
  grainAttribute.needsUpdate = true;
}

// ~6,000 graphite particles: they drift in a curl-noise field, then settle into the network.
export function ParticleField({ arrival, count, basic, seed = 11 }: ParticleFieldProps) {
  const points = useRef<Points>(null);
  const textVersion = useRef(0);
  const viewport = useThree((state) => state.viewport);

  const geometry = useMemo(() => buildGeometry(count, seed, arrivalNetwork), [count, seed]);

  const shader = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uDraw: { value: 0 },
          uSettle: { value: 0 },
          uName: { value: 0 },
          uNameFade: { value: 0 },
          uPixelToWorld: { value: new Vector3(1, 1, 1) },
          uNetworkCenter: { value: new Vector3() },
          uNetworkScale: { value: 1 },
          uPointer: { value: new Vector3(0, 0, 100) },
          uPointerActive: { value: 0 },
          uPixelRatio: { value: 1 },
          uHalf: { value: new Vector2(1, 1) },
          uInk: { value: tokenColor("--ink") },
          uSignal: { value: tokenColor("--signal") },
        },
      }),
    [],
  );

  const fallback = useMemo(
    () =>
      new PointsMaterial({
        color: tokenColor("--ink"),
        size: 1.6,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(
    () => () => {
      shader.dispose();
      fallback.dispose();
    },
    [shader, fallback],
  );

  useFrame((state) => {
    const object = points.current;
    const scene = arrival.current;
    if (!object || !scene) return;

    if (scene.textVersion !== textVersion.current) {
      textVersion.current = scene.textVersion;
      writeNameTargets(object.geometry, scene.text);
    }

    if (object.material instanceof ShaderMaterial) {
      const uniforms = object.material.uniforms;
      uniforms.uName.value = scene.name;
      uniforms.uNameFade.value = scene.nameFade;
      uniforms.uPixelToWorld.value.copy(scene.pixelToWorld);
      uniforms.uTime.value = scene.time;
      uniforms.uSettle.value = scene.settle;
      uniforms.uNetworkCenter.value.copy(scene.networkCenter);
      uniforms.uNetworkScale.value = scene.networkScale;
      uniforms.uPointer.value.copy(scene.pointerWorld);
      uniforms.uPointerActive.value = scene.pointerActive;
      uniforms.uPixelRatio.value = state.gl.getPixelRatio();
      uniforms.uHalf.value.set(viewport.width / 2, viewport.height / 2);
      object.scale.set(1, 1, 1);
    } else {
      object.scale.set(viewport.width / 2, viewport.height / 2, 1);
    }
  });

  return (
    <points
      ref={points}
      geometry={geometry}
      material={basic ? fallback : shader}
      frustumCulled={false}
      renderOrder={1}
    />
  );
}

"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  PointsMaterial,
  ShaderMaterial,
  Vector2,
  type Points,
} from "three";
import { createRandom } from "@/lib/noise";
import { tokenColor } from "./environment";
import { curlNoise } from "./glsl";

type ParticleFieldProps = {
  count: number;
  /** Set when a shader failed to compile: draw plain ink points instead. */
  basic: boolean;
  seed?: number;
};

const vertexShader = /* glsl */ `
${curlNoise}

attribute vec3 aHome;   // start position, x and y normalised to [-1, 1]
attribute vec2 aGrain;  // x: point size in CSS px, y: ink density

uniform float uTime;
uniform float uPixelRatio;
uniform vec2 uHalf;     // half the visible width and height at z = 0, in world units

varying float vInk;

void main() {
  vec3 home = vec3(aHome.xy * uHalf, aHome.z);

  // Two octaves of curl noise: a slow current, then a finer eddy sampled where the current left it.
  vec3 p = home + curlNoise(home * 0.32 + vec3(0.0, 0.0, uTime * 0.045)) * 0.42;
  p += curlNoise(p * 0.85 + vec3(uTime * 0.03, 0.0, 0.0)) * 0.1;

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = aGrain.x * uPixelRatio * (6.0 / -mvPosition.z);
  vInk = aGrain.y;
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 uInk;
varying float vInk;

void main() {
  // A soft graphite dot rather than a hard disc.
  float d = length(gl_PointCoord - 0.5);
  float alpha = smoothstep(0.5, 0.15, d) * vInk;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(uInk, alpha);
  #include <colorspace_fragment>
}
`;

function buildGeometry(count: number, seed: number) {
  const random = createRandom(seed);
  const home = new Float32Array(count * 3);
  const grain = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    home[i * 3] = random() * 2 - 1;
    home[i * 3 + 1] = random() * 2 - 1;
    home[i * 3 + 2] = -1.6 + random() * 2.4;
    // Mostly fine graphite with the odd heavier fleck.
    grain[i * 2] = 1.1 + random() ** 3 * 2.2;
    grain[i * 2 + 1] = 0.34 + random() * 0.5;
  }

  const geometry = new BufferGeometry();
  // `position` is only read by the basic fallback material (scaled by the object); the shader uses aHome.
  geometry.setAttribute("position", new BufferAttribute(home, 3));
  geometry.setAttribute("aHome", new BufferAttribute(home, 3));
  geometry.setAttribute("aGrain", new BufferAttribute(grain, 2));
  return geometry;
}

// ~6,000 graphite particles drifting in a curl-noise field. All motion happens in the vertex shader.
export function ParticleField({ count, basic, seed = 11 }: ParticleFieldProps) {
  const points = useRef<Points>(null);
  const viewport = useThree((state) => state.viewport);
  const pixelRatio = useThree((state) => state.gl.getPixelRatio());

  const geometry = useMemo(() => buildGeometry(count, seed), [count, seed]);

  const shader = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uHalf: { value: new Vector2(1, 1) },
          uInk: { value: tokenColor("--ink") },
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

  useFrame((_, delta) => {
    const object = points.current;
    if (!object) return;
    const material = object.material;
    if (material instanceof ShaderMaterial) {
      // Clamp so a paused or backgrounded tab resumes where it left off instead of jumping.
      material.uniforms.uTime.value += Math.min(delta, 0.1);
      material.uniforms.uPixelRatio.value = pixelRatio;
      material.uniforms.uHalf.value.set(viewport.width / 2, viewport.height / 2);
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
    />
  );
}

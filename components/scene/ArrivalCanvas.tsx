"use client";

import { Canvas, type RootState } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { createArrivalState, type ArrivalState } from "./arrival";
import { ArrivalDirector } from "./ArrivalDirector";
import { isLowPower } from "./environment";
import { NeuralNet } from "./NeuralNet";
import { ParticleField } from "./ParticleField";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import styles from "./ArrivalCanvas.module.css";

type ArrivalCanvasProps = {
  paused: boolean;
  onReady: () => void;
  onFail: () => void;
};

// The arrival scene's WebGL layer. Loaded lazily, after first paint, by ArrivalScene.
export default function ArrivalCanvas({ paused, onReady, onFail }: ArrivalCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const arrival = useRef<ArrivalState | null>(null);
  const [lowPower] = useState(isLowPower);
  const [visible, setVisible] = useState(true);
  const [basic, setBasic] = useState(false);

  // DOM inputs: where the network box sits, and where the pointer is, in px relative to the canvas.
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    arrival.current ??= createArrivalState();
    const scene = arrival.current;
    const box = element.parentElement?.querySelector<HTMLElement>("[data-network-box]") ?? null;

    const measure = () => {
      const frame = element.getBoundingClientRect();
      if (!box) return;
      const rect = box.getBoundingClientRect();
      scene.networkBox = { x: rect.left - frame.left, y: rect.top - frame.top, width: rect.width, height: rect.height };
    };
    const onPointerMove = (event: PointerEvent) => {
      const frame = element.getBoundingClientRect();
      scene.pointer = { x: event.clientX - frame.left, y: event.clientY - frame.top };
      scene.pointerMovedAt = performance.now() / 1000;
    };
    const onPointerLeave = () => {
      scene.pointer = null;
    };

    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    if (box) resize.observe(box);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    // Stop rendering entirely while the hero is scrolled out of view.
    const intersection = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    intersection.observe(element);

    return () => {
      resize.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const handleCreated = useCallback(
    ({ gl }: RootState) => {
      let logged = false;
      gl.debug.onShaderError = (context, program, vertexShader, fragmentShader) => {
        if (!logged) {
          logged = true;
          console.error(
            "[scene] Shader failed to compile, using basic ink materials.",
            context.getProgramInfoLog(program),
            context.getShaderInfoLog(vertexShader),
            context.getShaderInfoLog(fragmentShader),
          );
        }
        setBasic(true);
      };
      gl.domElement.addEventListener(
        "webglcontextlost",
        (event) => {
          event.preventDefault();
          console.warn("[scene] WebGL context lost, showing the static ink network.");
          onFail();
        },
        { once: true },
      );
      onReady();
    },
    [onFail, onReady],
  );

  return (
    <div ref={container} className={styles.canvas}>
      <SceneErrorBoundary onError={onFail}>
        <Canvas
          frameloop={paused || !visible ? "never" : "always"}
          dpr={[1, lowPower ? 1.25 : 1.75]}
          camera={{ fov: 35, position: [0, 0, 6], near: 0.1, far: 40 }}
          gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
          flat
          onCreated={handleCreated}
          aria-hidden="true"
        >
          <ArrivalDirector arrival={arrival} />
          <NeuralNet arrival={arrival} basic={basic} />
          <ParticleField arrival={arrival} count={lowPower ? 3000 : 6000} basic={basic} />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}

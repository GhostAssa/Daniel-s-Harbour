"use client";

import { Canvas, type RootState } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { isLowPower } from "./environment";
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
  const [lowPower] = useState(isLowPower);
  const [visible, setVisible] = useState(true);
  const [basic, setBasic] = useState(false);

  // Stop rendering entirely while the hero is scrolled out of view.
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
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
          <ParticleField count={lowPower ? 3000 : 6000} basic={basic} />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}

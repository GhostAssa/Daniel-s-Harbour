"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { hasWebGL } from "./environment";
import styles from "./ArrivalScene.module.css";

// three.js and the shaders load only after first paint, and only when they will be used.
const ArrivalCanvas = dynamic(() => import("./ArrivalCanvas"), { ssr: false });

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const getReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const subscribeNever = () => () => {};
const getServerUnknown = () => null;

export type SceneMode = "pending" | "loading" | "live" | "static";

/**
 * Decides between the live arrival scene and the static ink network, and reports the decision
 * on <html data-scene> so CSS can swap the two without layout shift.
 */
export function ArrivalScene() {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerUnknown);
  const webgl = useSyncExternalStore(subscribeNever, hasWebGL, getServerUnknown);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  let mode: SceneMode = "pending";
  if (reducedMotion !== null && webgl !== null) {
    if (reducedMotion || !webgl || failed) mode = "static";
    else mode = ready ? "live" : "loading";
  }

  useEffect(() => {
    if (mode === "pending") return;
    const root = document.documentElement;
    root.dataset.scene = mode;
    return () => {
      delete root.dataset.scene;
    };
  }, [mode]);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => setFailed(true), []);

  // Pausing mid-arrival must never leave the name hidden: hand it straight to the DOM.
  const togglePaused = () => {
    document.documentElement.dataset.arrival = "named";
    setPaused((value) => !value);
  };

  if (mode !== "loading" && mode !== "live") return null;

  return (
    <>
      <ArrivalCanvas paused={paused} onReady={handleReady} onFail={handleFail} />
      {mode === "live" ? (
        <button type="button" className={styles.pause} onClick={togglePaused}>
          {paused ? "Play motion" : "Pause motion"}
        </button>
      ) : null}
    </>
  );
}

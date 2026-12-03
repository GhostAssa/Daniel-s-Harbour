"use client";

import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { advanceArrival, type ArrivalState } from "./arrival";

type ArrivalDirectorProps = {
  arrival: RefObject<ArrivalState | null>;
};

// Runs before every other frame callback (negative priority) so the scene components all read
// the same clock, settle progress and pointer position. Renders nothing.
export function ArrivalDirector({ arrival }: ArrivalDirectorProps) {
  useFrame(({ size, viewport }, delta) => {
    if (arrival.current) advanceArrival(arrival.current, delta, size, viewport);
  }, -1);

  return null;
}

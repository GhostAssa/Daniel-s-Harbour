"use client";

import { Component, type ReactNode } from "react";

type SceneErrorBoundaryProps = {
  children: ReactNode;
  /** Called once when the 3D scene throws; the caller switches to the static ink fallback. */
  onError: (error: unknown) => void;
};

type SceneErrorBoundaryState = { failed: boolean };

// Top-level boundary around every <Canvas>. A crash in the scene must never take the page with it.
export class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
  state: SceneErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[scene] 3D scene failed, showing the static ink network instead.", error);
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

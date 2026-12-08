"use client";

import { useEffect, useRef, useState } from "react";
import type { SceneMode } from "./engine";

/**
 * Mounts the WebGL scene behind the page.
 *
 * three.js is imported only after the page has loaded and the browser is
 * idle, so it never competes with the hero text for first paint (LCP).
 * Until it arrives — and on devices without WebGL2 — the CSS backdrop
 * underneath is what you see.
 */
export default function SceneCanvas({ mode = "story" }: { mode?: SceneMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let dispose: (() => void) | undefined;
    let cancelled = false;

    const start = () => {
      import("./engine")
        .then(({ createScene }) => {
          if (cancelled) return;
          const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          dispose = createScene(canvas, { mode, reducedMotion });
          requestAnimationFrame(() => setLive(true));
        })
        .catch(() => {
          // No WebGL2, or the chunk failed. The CSS backdrop stays.
        });
    };

    let idleId = 0;
    let timeoutId = 0;
    const schedule = () => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(start, { timeout: 1200 });
      } else {
        timeoutId = globalThis.setTimeout(start, 200) as unknown as number;
      }
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      if (idleId) window.cancelIdleCallback?.(idleId);
      if (timeoutId) clearTimeout(timeoutId);
      dispose?.();
    };
  }, [mode]);

  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-fallback" />
      <canvas ref={canvasRef} className="scene-canvas" data-live={live} />
      <div className="scene-veil" />
      <div className="scene-grain" />
    </div>
  );
}

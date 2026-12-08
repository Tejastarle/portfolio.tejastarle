"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";

function Counter({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const reduced = useReducedMotion();
  // Server HTML carries the real number (crawlers, no-JS); the client
  // counts up from zero once the row is on screen.
  const [value, setValue] = useState(to);

  useEffect(() => {
    if (!inView || reduced) return;
    const controls = animate(0, to, {
      duration: 1.4,
      delay: 0.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, reduced, to]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

/** Proof row under the hero: four facts from the résumé. */
export default function Metrics() {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 border-t border-paper/10 pt-6 sm:grid-cols-4">
      {site.metrics.map((m) => (
        <div key={m.label} className="flex flex-col gap-1">
          <dt className="order-2 text-sm leading-snug text-dim">{m.label}</dt>
          <dd className="display order-1 text-[2rem] text-paper sm:text-[2.5rem]">
            <Counter to={m.value} suffix={m.suffix} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

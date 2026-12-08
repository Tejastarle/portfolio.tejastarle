"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import type { Experience } from "@/lib/types";

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : "Present";

/** Career timeline: the line draws itself as you scroll. */
export default function Timeline({ items }: { items: Experience[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.001 });

  return (
    <ol ref={ref} className="relative">
      <span aria-hidden="true" className="absolute left-[7px] top-2 bottom-2 w-px bg-paper/10" />
      <motion.span
        aria-hidden="true"
        style={{ scaleY: reduced ? 1 : scaleY }}
        className="absolute left-[7px] top-2 bottom-2 w-px origin-top bg-gradient-to-b from-gold via-gold/60 to-gold/10"
      />

      {items.map((job, i) => {
        const current = job.end_date === null;
        return (
          <motion.li
            key={job.id}
            initial={reduced ? false : { opacity: 0, x: -14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="relative pb-5 pl-9 last:pb-0 sm:pl-11"
          >
            <span aria-hidden="true" className="absolute left-0 top-7 flex h-[15px] w-[15px] items-center justify-center">
              {current && <span className="ping-soft absolute h-full w-full rounded-full bg-jade/50" />}
              <span
                className={`relative h-[15px] w-[15px] rounded-full border-2 ${
                  current ? "border-jade bg-jade" : "border-gold/60 bg-ink-3"
                }`}
              />
            </span>

            <article className="panel rounded-2xl p-5 sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-lg font-semibold text-paper sm:text-xl">{job.role}</h3>
                <p className="text-sm text-dim">
                  <time dateTime={job.start_date}>{fmt(job.start_date)}</time>
                  {" – "}
                  {job.end_date ? (
                    <time dateTime={job.end_date}>{fmt(job.end_date)}</time>
                  ) : (
                    <span className="text-jade">Present</span>
                  )}
                </p>
              </div>
              <p className="mt-1 text-sm">
                <span className="font-medium text-gold">{job.company}</span>
                {job.location && <span className="text-dim">, {job.location}</span>}
                {job.employment_type && job.employment_type !== "Full-time" && (
                  <span className="text-dim"> ({job.employment_type.toLowerCase()})</span>
                )}
              </p>

              <ul className="mt-4 space-y-2">
                {job.highlights.map((h, hi) => (
                  <li key={hi} className="flex gap-3 text-sm leading-relaxed text-paper/75 sm:text-[15px]">
                    <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-gold/70" aria-hidden="true" />
                    {h}
                  </li>
                ))}
              </ul>
            </article>
          </motion.li>
        );
      })}
    </ol>
  );
}

"use client";

import { motion, useReducedMotion } from "framer-motion";
import { skillGroups } from "@/content/resume";

/** Skills as a two-column index: where it's used, then what. */
export default function Skills() {
  const reduced = useReducedMotion();
  return (
    <dl className="border-t border-paper/10">
      {skillGroups.map((g, i) => (
        <motion.div
          key={g.title}
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.6, delay: Math.min(i * 0.05, 0.3), ease: [0.16, 1, 0.3, 1] }}
          className="group grid gap-1.5 border-b border-paper/10 py-4 sm:grid-cols-[14rem_1fr] sm:gap-8 sm:py-5"
        >
          <dt className="font-semibold text-paper transition-colors duration-200 group-hover:text-gold">{g.title}</dt>
          <dd className="leading-relaxed text-paper/70">{g.items.join(", ")}</dd>
        </motion.div>
      ))}
    </dl>
  );
}

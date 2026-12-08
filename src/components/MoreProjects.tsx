"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Project } from "@/lib/types";

const INITIAL = 6;

/** Everything that isn't a featured case study, as a compact two-column index. */
export default function MoreProjects({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  if (!projects.length) return null;

  const first = projects.slice(0, INITIAL);
  const rest = projects.slice(INITIAL);

  return (
    <div className="mt-20 lg:mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h3 className="display text-2xl text-paper sm:text-3xl">More projects</h3>
        <a
          href="https://github.com/Tejastarle?tab=repositories"
          target="_blank"
          rel="noopener"
          className="link inline-flex items-center gap-1 text-sm text-dim"
        >
          All repositories on GitHub
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <ul className="mt-6 grid border-t border-paper/10 sm:grid-cols-2 sm:gap-x-10">
        {first.map((p) => (
          <Row key={p.id} project={p} />
        ))}
        <AnimatePresence initial={false}>
          {open &&
            rest.map((p, i) => (
              <motion.li
                key={p.id}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.4, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                className="border-b border-paper/10"
              >
                <RowLink project={p} />
              </motion.li>
            ))}
        </AnimatePresence>
      </ul>

      {rest.length > 0 && (
        <button
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-paper/80 transition-colors hover:text-gold"
        >
          {open ? "Show fewer" : `Show ${rest.length} more`}
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      )}
    </div>
  );
}

function Row({ project }: { project: Project }) {
  return (
    <li className="border-b border-paper/10">
      <RowLink project={project} />
    </li>
  );
}

function RowLink({ project }: { project: Project }) {
  return (
    <Link href={`/projects/${project.slug}`} className="group flex items-start justify-between gap-4 py-4">
      <span className="min-w-0">
        <span className="block font-semibold text-paper transition-colors duration-200 group-hover:text-gold">
          {project.title}
        </span>
        <span className="mt-0.5 block text-sm leading-snug text-dim">{project.tagline}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 pt-0.5">
        <span className="mono text-xs text-dim">{project.year}</span>
        <ArrowUpRight
          className="h-4 w-4 text-dim transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}

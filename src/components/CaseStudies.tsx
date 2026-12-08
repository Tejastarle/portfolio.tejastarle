"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight, Check, Github } from "lucide-react";
import { caseStudies } from "@/content/caseStudies";
import type { Project } from "@/lib/types";

/**
 * Featured work as a stack of cards: on desktop each card pins and the next
 * slides over it while the one beneath recedes. Phones get a plain list.
 */
export default function CaseStudies({ projects }: { projects: Project[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <div ref={ref} className="relative">
      {projects.map((p, i) => (
        <Card key={p.id} project={p} index={i} total={projects.length} progress={scrollYProgress} />
      ))}
    </div>
  );
}

function Card({
  project,
  index,
  total,
  progress,
}: {
  project: Project;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const reduced = useReducedMotion();
  const cs = caseStudies[project.slug];
  const target = 1 - (total - 1 - index) * 0.04;
  const scale = useTransform(progress, [index / total, 1], [1, reduced ? 1 : target]);
  const dim = useTransform(progress, [index / total, 1], [0, reduced ? 0 : (total - 1 - index) * 0.2]);

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div
      className="mb-5 last:mb-0 lg:sticky lg:mb-[12vh]"
      style={{ top: `calc(96px + ${index * 22}px)`, zIndex: index + 1 }}
    >
      <motion.article
        style={{ scale }}
        onPointerMove={onMove}
        initial={reduced ? false : { opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="spotlight panel relative origin-top overflow-hidden rounded-[1.5rem] p-6 sm:p-9 lg:p-11"
        aria-labelledby={`cs-${project.slug}`}
      >
        <motion.div
          aria-hidden="true"
          style={{ opacity: dim }}
          className="pointer-events-none absolute inset-0 z-30 rounded-[inherit] bg-ink"
        />

        <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:gap-12">
          <div>
            <p className="text-sm text-dim">
              {cs?.role ?? "Project"}, {project.year}
            </p>

            <h3 id={`cs-${project.slug}`} className="display mt-3 text-[clamp(2rem,4.6vw,3.4rem)] text-paper">
              {project.title}
            </h3>
            <p className="measure mt-3 text-base leading-relaxed text-paper/80 sm:text-lg">{project.tagline}</p>

            {cs && (
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {cs.points.map((pt) => (
                  <li key={pt} className="flex gap-2.5 text-sm leading-relaxed text-paper/75">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    {pt}
                  </li>
                ))}
              </ul>
            )}

            <p className="mono mt-6 text-xs leading-relaxed text-dim">{project.stack.join(" / ")}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={`/projects/${project.slug}`} className="btn btn-primary group !min-h-0 !py-2.5">
                Read case study
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              {project.repo_url && (
                <a href={project.repo_url} target="_blank" rel="noopener" className="btn btn-ghost !min-h-0 !py-2.5">
                  <Github className="h-4 w-4" aria-hidden="true" />
                  Source
                </a>
              )}
            </div>
          </div>

          {cs && <FlowPanel flow={cs.flow} stat={cs.stat} />}
        </div>
      </motion.article>
    </div>
  );
}

function FlowPanel({ flow, stat }: { flow: string[]; stat: { value: string; label: string } }) {
  return (
    <div
      className="relative hidden flex-col rounded-2xl border border-paper/[0.07] bg-ink/55 p-6 lg:flex"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between text-xs text-dim">
        <span>Request path</span>
        <span className="inline-flex items-center gap-1.5 text-jade">
          <span className="h-1.5 w-1.5 rounded-full bg-jade" />
          live
        </span>
      </div>

      <ol className="mt-6 flex-1">
        {flow.map((node, k) => (
          <li key={node} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <span className="mt-1 h-3 w-3 rounded-full border border-gold/70 bg-ink-3 shadow-[0_0_12px_rgb(233_190_108/0.45)]" />
              {k < flow.length - 1 && (
                <span className="relative my-1 w-px flex-1 overflow-hidden bg-gradient-to-b from-gold/50 to-gold/10">
                  <span
                    className="flow-v-dot absolute left-1/2 h-2 w-[3px] -translate-x-1/2 rounded-full bg-jade shadow-[0_0_10px_2px_rgb(53_214_176/0.7)]"
                    style={{ animationDelay: `${k * 0.45}s` }}
                  />
                </span>
              )}
            </div>
            <span className="mono pb-5 text-sm text-paper/85">{node}</span>
          </li>
        ))}
      </ol>

      <div className="mt-2 border-t border-paper/[0.07] pt-5">
        <div className="display text-5xl text-gold">{stat.value}</div>
        <div className="mt-1 text-sm text-dim">{stat.label}</div>
      </div>
    </div>
  );
}

"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Download, Github, Linkedin, Mail } from "lucide-react";
import { useRef } from "react";
import AskBar from "./assistant/AskBar";
import Metrics from "./Metrics";
import { Magnetic } from "./motion";
import { site } from "@/lib/site";

const NAME = ["Tejas", "Tarle"];
const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The page's one orchestrated moment: the name rises letter by letter, then
 * the line, the assistant prompt and the proof row follow in sequence.
 */
export default function Hero() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -90]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const rise = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: EASE },
        };

  return (
    <section
      ref={ref}
      id="top"
      aria-label="Introduction"
      className="above-scene relative flex min-h-[100svh] flex-col gutter pt-[41svh] pb-8 sm:pt-28 lg:pt-24"
    >
      <motion.div style={{ y, opacity: fade }} className="shell flex flex-1 flex-col justify-end sm:justify-center">
        <div className="max-w-[38rem]">
          <motion.p {...rise(0.15)} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-2 rounded-full border border-jade/30 bg-jade/10 px-3 py-1 font-medium text-jade">
              <span className="relative flex h-1.5 w-1.5">
                <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-jade" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-jade" />
              </span>
              Open to backend and AI roles
            </span>
            <span className="text-dim">Nashik, India</span>
          </motion.p>

          <h1
            className="display mt-5 text-[clamp(3.4rem,13vw,7.25rem)] text-paper sm:mt-6"
            style={{ perspective: 800 }}
          >
            {NAME.map((word, wi) => (
              <span key={word} className="inline-block whitespace-nowrap">
                {word.split("").map((ch, i) => (
                  <motion.span
                    key={i}
                    initial={reduced ? false : { opacity: 0, y: "0.45em", rotateX: -75 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    transition={{ duration: 0.95, delay: 0.3 + (wi * 5 + i) * 0.045, ease: EASE }}
                    className="inline-block origin-bottom"
                  >
                    {ch}
                  </motion.span>
                ))}
                {wi === 0 ? <span className="inline-block w-[0.25em]" /> : null}
              </span>
            ))}
          </h1>

          <motion.p
            {...rise(0.85)}
            className="mt-5 max-w-[34rem] text-lg leading-relaxed text-paper/80 sm:mt-6 sm:text-xl"
          >
            Backend developer at {site.employer.replace(" Pvt. Ltd.", "")}. I build Java and Node.js
            services, payment systems and AI agents that hold up in production.
          </motion.p>

          <motion.div {...rise(1.05)} className="mt-7 sm:mt-8">
            <AskBar />
          </motion.div>

          <motion.div {...rise(1.2)} className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
            <Magnetic>
              <a href={site.resume} target="_blank" rel="noopener" className="btn btn-primary">
                <Download className="h-4 w-4" aria-hidden="true" />
                Résumé
              </a>
            </Magnetic>
            <Magnetic>
              <a href={`mailto:${site.email}`} className="btn btn-ghost">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Email me
              </a>
            </Magnetic>
            <a href={site.github} target="_blank" rel="noopener me" aria-label="GitHub profile" className="icon-btn">
              <Github className="h-4 w-4" />
            </a>
            <a href={site.linkedin} target="_blank" rel="noopener me" aria-label="LinkedIn profile" className="icon-btn">
              <Linkedin className="h-4 w-4" />
            </a>
          </motion.div>
        </div>
      </motion.div>

      <motion.div {...rise(1.4)} className="shell mt-12 sm:mt-14">
        <Metrics />
      </motion.div>
    </section>
  );
}

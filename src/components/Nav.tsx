"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Menu, Sparkles, X } from "lucide-react";
import { askAssistant } from "@/lib/assistant/client";
import { lockScroll, scrollToId } from "@/lib/scroll-lock";
import { site } from "@/lib/site";

export const SECTIONS = [
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];

export default function Nav({ base = "" }: { base?: string }) {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ["top", ...SECTIONS.map((s) => s.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      io.disconnect();
    };
  }, []);

  // Freeze the page behind the open mobile menu.
  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    return () => lockScroll(false);
  }, [open]);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="nav-scrim"
            aria-hidden="true"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 bg-ink/85 backdrop-blur-sm md:hidden"
          />
        )}
      </AnimatePresence>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color] duration-500 ${
          open ? "border-b border-paper/[0.06] bg-ink" : solid ? "border-b border-paper/[0.06] bg-ink/75 backdrop-blur-xl" : "border-b border-transparent"
        }`}
      >
        <div className="gutter mx-auto flex h-16 max-w-[1300px] items-center justify-between">
          <a href={`${base}#top`} className="mono text-sm font-bold tracking-tight" aria-label={`${site.name}, home`}>
            tejas<span className="text-gold">.</span>tarle
          </a>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {SECTIONS.map((l) => (
              <a
                key={l.id}
                href={`${base}#${l.id}`}
                className={`relative isolate rounded-full px-3.5 py-1.5 text-sm transition-colors duration-200 ${
                  active === l.id ? "text-ink" : "text-paper/70 hover:text-paper"
                }`}
              >
                {active === l.id && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-gold"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                {l.label}
              </a>
            ))}
            <a
              href={site.resume}
              target="_blank"
              rel="noopener"
              className="ml-3 rounded-full border border-gold/70 px-4 py-1.5 text-sm font-semibold text-gold transition-colors duration-200 hover:bg-gold hover:text-ink"
            >
              Résumé
            </a>
          </nav>

          <button
            onClick={() => setOpen((v) => !v)}
            className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center text-paper md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Reading progress */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progress }}
          className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-gold/80"
        />

        <AnimatePresence>
          {open && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden md:hidden"
            >
              <div className="gutter pb-6">
                {SECTIONS.map((l, i) => (
                  <motion.a
                    key={l.id}
                    href={`${base}#${l.id}`}
                    onClick={(e) => {
                      setOpen(false);
                      if (base) return; // another page: let the link navigate
                      e.preventDefault();
                      lockScroll(false);
                      requestAnimationFrame(() => scrollToId(l.id));
                    }}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.04 }}
                    className={`display block border-b border-paper/[0.06] py-3.5 text-[1.75rem] ${
                      active === l.id ? "text-gold" : "text-paper"
                    }`}
                  >
                    {l.label}
                  </motion.a>
                ))}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-5 grid grid-cols-2 gap-2.5"
                >
                  <a href={site.resume} target="_blank" rel="noopener" className="btn btn-primary">
                    Résumé
                  </a>
                  <button
                    onClick={() => {
                      setOpen(false);
                      askAssistant();
                    }}
                    className="btn btn-ghost"
                  >
                    <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                    Ask AI
                  </button>
                </motion.div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

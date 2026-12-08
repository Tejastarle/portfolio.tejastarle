import type Lenis from "lenis";

/**
 * Shared handle on the Lenis instance so overlays (the assistant sheet on
 * phones) can pause page scrolling while they're open.
 */
let instance: Lenis | null = null;

export function registerLenis(l: Lenis | null) {
  instance = l;
}

export function lockScroll(locked: boolean) {
  if (locked) instance?.stop();
  else instance?.start();
  document.documentElement.style.overflow = locked ? "hidden" : "";
}

/** Smooth-scrolls to a section, through Lenis when it's running. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (instance) instance.scrollTo(el, { offset: -72, duration: 1.2, force: true });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
}

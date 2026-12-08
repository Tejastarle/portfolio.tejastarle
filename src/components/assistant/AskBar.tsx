"use client";

import { ArrowUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { askAssistant, STARTERS } from "@/lib/assistant/client";

/**
 * Hero prompt for the portfolio assistant. On desktop you type here and
 * the chat opens with the answer; on touch screens it opens the chat sheet
 * directly, so the keyboard only comes up once, in the chat.
 * The placeholder types out sample questions while the field is empty.
 */
export default function AskBar() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [hint, setHint] = useState(STARTERS[0]);
  const hintRef = useRef(STARTERS[0]);

  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Typewriter placeholder: hold, erase, type the next question. Pauses
  // while the bar is off screen so it costs nothing after the hero.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (formRef.current) io.observe(formRef.current);

    let i = 0;
    let n = STARTERS[0].length;
    let phase: "hold" | "erase" | "type" = "hold";
    let ticks = 0;
    const id = window.setInterval(() => {
      if (!visible) return;
      if (phase === "hold") {
        if (++ticks > 65) {
          phase = "erase";
          ticks = 0;
        }
        return;
      }
      if (phase === "erase") {
        n = Math.max(0, n - 2);
        if (n === 0) {
          i = (i + 1) % STARTERS.length;
          phase = "type";
        }
      } else {
        n = Math.min(STARTERS[i].length, n + 1);
        if (n === STARTERS[i].length) phase = "hold";
      }
      hintRef.current = STARTERS[i];
      setHint(STARTERS[i].slice(0, n));
    }, 40);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = value.trim() || hintRef.current;
    askAssistant(q);
    setValue("");
  };

  return (
    <form ref={formRef} onSubmit={submit} role="search" aria-label="Ask about Tejas">
      <label htmlFor="hero-ask" className="sr-only">
        Ask my assistant about my experience
      </label>
      <div className="group relative flex items-center gap-3 rounded-2xl border border-paper/15 bg-ink/65 py-2 pl-4 pr-2 backdrop-blur-md transition-colors duration-300 focus-within:border-gold/70 hover:border-paper/30">
        <Sparkles className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <div className="relative min-w-0 flex-1">
          <input
            id="hero-ask"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onClick={coarse ? () => askAssistant() : undefined}
            readOnly={coarse}
            autoComplete="off"
            enterKeyHint="send"
            maxLength={500}
            className="w-full cursor-text bg-transparent py-2 text-[15px] text-paper outline-none placeholder:text-transparent focus-visible:outline-none"
            placeholder={STARTERS[0]}
          />
          {!value && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 flex items-center overflow-hidden whitespace-nowrap text-[15px] text-dim"
            >
              {focused ? "Ask anything about my work" : hint}
              {!focused && <span className="caret ml-px inline-block h-4 w-px bg-gold/80" />}
            </span>
          )}
        </div>
        <button
          type="submit"
          aria-label="Ask"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gold text-ink transition-transform duration-200 hover:scale-105 active:scale-95"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2.5 pl-1 text-[13px] text-dim">
        My AI assistant answers from my résumé and projects.
      </p>
    </form>
  );
}

"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUp, RotateCcw, Sparkles, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";
import { ASK_EVENT, STARTERS, type AskDetail } from "@/lib/assistant/client";
import { lockScroll } from "@/lib/scroll-lock";

type Msg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: string[];
  pending?: boolean;
};

type Stream = { id: string; text: string; shown: number; done: boolean; sources: string[]; last: number };

const STORE = "tt-assistant-v1";
const EASE = [0.16, 1, 0.3, 1] as const;
const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * The portfolio assistant. A floating launcher opens a chat panel on
 * desktop and a full-screen sheet on phones. Answers come from the site's
 * own engine via /api/chat; if that can't be reached (offline, static
 * hosting), the same engine runs in the browser instead.
 */
export default function ChatWidget({ launcherAlways = false }: { launcherAlways?: boolean }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const messagesRef = useRef<Msg[]>([]);
  const busyRef = useRef(false);
  const streamRef = useRef<Stream | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const rafRef = useRef(0);
  const reducedRef = useRef(false);
  const stickToBottom = useRef(true);

  messagesRef.current = messages;
  reducedRef.current = !!reduced;

  /* --- environment ------------------------------------------------ */

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);

    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.55);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "[]") as Msg[];
      if (Array.isArray(saved)) setMessages(saved.filter((m) => !m.pending && m.content));
    } catch {
      /* storage unavailable */
    }

    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (busy) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-30)));
    } catch {
      /* storage unavailable */
    }
  }, [messages, busy]);

  /* --- streaming reveal ------------------------------------------ */

  const pump = useCallback(() => {
    const s = streamRef.current;
    if (!s) return;
    // Time-based typing: at least 140 chars/s, and never more than ~0.7s
    // behind the text received, whatever the frame rate.
    const now = performance.now();
    const dt = Math.min(400, now - s.last);
    s.last = now;
    if (s.shown < s.text.length) {
      const remaining = s.text.length - s.shown;
      const step = Math.max(1, Math.round(dt * Math.max(0.14, remaining / 700)));
      s.shown = reducedRef.current ? s.text.length : Math.min(s.text.length, s.shown + step);
      const shown = s.text.slice(0, s.shown);
      setMessages((ms) => ms.map((m) => (m.id === s.id ? { ...m, content: shown } : m)));
    } else if (s.done) {
      const { text, sources, id } = s;
      setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, content: text, sources, pending: false } : m)));
      streamRef.current = null;
      busyRef.current = false;
      setBusy(false);
      return;
    }
    rafRef.current = requestAnimationFrame(pump);
  }, []);

  /* --- sending ----------------------------------------------------- */

  const send = useCallback(
    async (raw: string) => {
      const q = raw.trim().slice(0, 500);
      if (!q || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      stickToBottom.current = true;

      const user: Msg = { id: uid(), role: "user", content: q };
      const reply: Msg = { id: uid(), role: "assistant", content: "", pending: true };
      const history = [...messagesRef.current.filter((m) => !m.pending), user];
      setMessages([...history, reply]);
      setInput("");

      const stream: Stream = { id: reply.id, text: "", shown: 0, done: false, sources: [], last: performance.now() };
      streamRef.current = stream;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(pump);

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const payload = history.slice(-10).map(({ role, content }) => ({ role, content }));

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: payload }),
          signal: ctrl.signal,
        });
        if (res.status === 429) {
          stream.text = await res.text();
        } else if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status}`);
        } else {
          try {
            stream.sources = JSON.parse(decodeURIComponent(res.headers.get("x-assistant-sources") ?? "%5B%5D"));
          } catch {
            stream.sources = [];
          }
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            stream.text += decoder.decode(value, { stream: true });
          }
          stream.text += decoder.decode();
        }
        if (!stream.text.trim()) throw new Error("Empty reply");
      } catch {
        if (ctrl.signal.aborted) return;
        if (!stream.text.trim()) {
          // Couldn't reach the server: answer from the résumé in the browser.
          const { answer, buildKb } = await import("@/lib/assistant/engine");
          const r = answer(payload, buildKb());
          stream.text = r.text;
          stream.sources = r.sources;
        }
      } finally {
        stream.done = true;
      }
    },
    [pump]
  );

  const reset = () => {
    abortRef.current?.abort();
    cancelAnimationFrame(rafRef.current);
    streamRef.current = null;
    busyRef.current = false;
    setBusy(false);
    setMessages([]);
    setInput("");
    try {
      sessionStorage.removeItem(STORE);
    } catch {
      /* storage unavailable */
    }
    if (!mobile) inputRef.current?.focus();
  };

  /* --- open / close ------------------------------------------------ */

  const openPanel = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement;
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    const back = returnFocus.current;
    if (back && document.contains(back)) requestAnimationFrame(() => back.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    const onAsk = (e: Event) => {
      const { question } = (e as CustomEvent<AskDetail>).detail ?? {};
      openPanel();
      if (question) send(question);
    };
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  }, [openPanel, send]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);

    let undo = () => {};
    if (mobile) {
      // Full-screen sheet: freeze the page, pause the 3D scene behind it,
      // and track the on-screen keyboard.
      lockScroll(true);
      window.dispatchEvent(new CustomEvent("scene:pause", { detail: true }));
      const vv = window.visualViewport;
      const panel = panelRef.current;
      const sync = () => {
        if (!vv || !panel) return;
        panel.style.setProperty("--chat-vh", `${vv.height}px`);
        panel.style.top = `${vv.offsetTop}px`;
        if (listRef.current && stickToBottom.current) listRef.current.scrollTop = listRef.current.scrollHeight;
      };
      sync();
      vv?.addEventListener("resize", sync);
      vv?.addEventListener("scroll", sync);
      undo = () => {
        lockScroll(false);
        window.dispatchEvent(new CustomEvent("scene:pause", { detail: false }));
        vv?.removeEventListener("resize", sync);
        vv?.removeEventListener("scroll", sync);
        panel?.style.removeProperty("--chat-vh");
        if (panel) panel.style.top = "";
      };
    } else {
      const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 120);
      undo = () => window.clearTimeout(t);
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      undo();
    };
  }, [open, mobile, close]);

  /* --- keep the newest message in view ----------------------------- */

  useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  const onListScroll = () => {
    const el = listRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  /* --- input ------------------------------------------------------- */

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    send(input);
    if (mobile) inputRef.current?.blur();
  };

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.content.toLowerCase()));
  const suggestions = STARTERS.filter((s) => !asked.has(s.toLowerCase()));
  const last = messages.at(-1);
  const showFollowUps = !busy && last?.role === "assistant" && !last.pending;

  const panelMotion = mobile
    ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
    : { initial: { opacity: 0, y: 18, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 18, scale: 0.96 } };

  return (
    <>
      {/* Launcher */}
      <AnimatePresence>
        {!open && (launcherAlways || scrolled) && (
          <motion.button
            key="launcher"
            onClick={openPanel}
            initial={reduced ? false : { opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.8, y: 12 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="launcher-safe group fixed right-4 z-[55] flex h-14 cursor-pointer items-center gap-3 rounded-full border border-gold/30 bg-ink-2/90 pl-1.5 pr-1.5 shadow-[0_10px_40px_-10px_rgb(0_0_0/0.8)] backdrop-blur-xl transition-colors hover:border-gold/70 sm:right-6 sm:pr-5"
            aria-label="Ask my AI assistant"
            aria-haspopup="dialog"
          >
            <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gold text-ink">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-ink-2 bg-jade" />
            </span>
            <span className="hidden text-sm font-semibold text-paper sm:block">Ask AI about me</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            ref={panelRef}
            role="dialog"
            aria-modal={mobile}
            aria-labelledby="chat-title"
            data-lenis-prevent
            {...(reduced ? { initial: false } : panelMotion)}
            transition={mobile ? { type: "spring", stiffness: 340, damping: 36 } : { duration: 0.35, ease: EASE }}
            style={{ transformOrigin: "bottom right" }}
            className="chat-panel fixed inset-x-0 top-0 z-[60] flex flex-col bg-ink-2 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6 sm:w-[400px] sm:rounded-2xl sm:border sm:border-paper/12 sm:bg-ink-2/95 sm:shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)] sm:backdrop-blur-xl"
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-paper/10 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-3">
              <span className="relative shrink-0">
                <Image
                  src="/images/tejas-small.webp"
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover object-[50%_20%]"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-ink-2 bg-jade" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="chat-title" className="truncate font-semibold leading-tight text-paper">
                  Tejas&apos;s AI assistant
                </h2>
                <p className="truncate text-xs text-dim">Answers from his résumé and projects</p>
              </div>
              {messages.length > 0 && (
                <button
                  onClick={reset}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-dim transition-colors hover:bg-paper/5 hover:text-paper"
                  aria-label="Start a new chat"
                  title="New chat"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={close}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-dim transition-colors hover:bg-paper/5 hover:text-paper"
                aria-label="Close assistant"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={listRef}
              onScroll={onListScroll}
              data-lenis-prevent
              className="chat-scroll flex-1 space-y-4 overflow-y-auto px-4 py-5"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
            >
              <Bubble role="assistant">
                <p>
                  Hi, I&apos;m Tejas&apos;s assistant. Ask me about his experience, AI work, projects, or how to reach him.
                </p>
              </Bubble>

              {messages.length === 0 && (
                <Suggestions items={suggestions} onPick={send} label="Try asking" />
              )}

              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <Bubble role={m.role} busy={m.pending}>
                    {m.role === "user" ? (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    ) : m.pending && !m.content ? (
                      <span className="typing flex h-5 items-center gap-1" aria-label="Thinking">
                        <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                        <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                        <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                      </span>
                    ) : (
                      <Markdown text={m.content} />
                    )}
                  </Bubble>
                  {m.role === "assistant" && !m.pending && !!m.sources?.length && (
                    <p className="mt-1.5 pl-1 text-[11px] text-dim">From: {m.sources.join(", ")}</p>
                  )}
                </motion.div>
              ))}

              {showFollowUps && suggestions.length > 0 && (
                <Suggestions items={suggestions.slice(0, 3)} onPick={send} label="Ask next" />
              )}
            </div>

            {/* Composer */}
            <form onSubmit={submit} className="border-t border-paper/10 p-3">
              <div className="flex items-end gap-2 rounded-xl border border-paper/12 bg-ink/70 py-1.5 pl-3.5 pr-1.5 transition-colors focus-within:border-gold/60">
                <label htmlFor="chat-input" className="sr-only">
                  Your question
                </label>
                <textarea
                  id="chat-input"
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={500}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  enterKeyHint="send"
                  placeholder="Ask about Tejas's work"
                  className="max-h-[120px] min-h-[2.25rem] flex-1 resize-none bg-transparent py-1.5 text-base text-paper outline-none placeholder:text-dim focus-visible:outline-none sm:text-[15px]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || busy}
                  aria-label="Send"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-gold text-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-dim">
                Answers come only from Tejas&apos;s <a href="/resume.pdf" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-gold">résumé</a> and projects.
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Bubble({
  role,
  busy,
  children,
}: {
  role: "user" | "assistant";
  busy?: boolean;
  children: React.ReactNode;
}) {
  const user = role === "user";
  return (
    <div className={`flex ${user ? "justify-end" : "justify-start"}`}>
      <div
        aria-busy={busy || undefined}
        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed ${
          user
            ? "rounded-br-md border border-gold/25 bg-gold/15 text-paper"
            : "rounded-bl-md border border-paper/[0.06] bg-paper/[0.045] text-paper/85"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function Suggestions({ items, onPick, label }: { items: string[]; onPick: (q: string) => void; label: string }) {
  return (
    <div>
      <p className="mb-2 pl-1 text-xs text-dim">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="cursor-pointer rounded-full border border-paper/15 bg-ink/40 px-3 py-1.5 text-left text-[13px] text-paper/85 transition-colors hover:border-gold/60 hover:text-gold"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

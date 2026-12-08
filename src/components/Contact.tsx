"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Github, Linkedin, MessageCircle, Phone } from "lucide-react";
import { Magnetic, Reveal, SplitWords } from "./motion";
import { askAssistant } from "@/lib/assistant/client";
import { site } from "@/lib/site";

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  const links = [
    { href: site.linkedin, icon: Linkedin, label: "LinkedIn", sub: "in/tejas-tarle" },
    { href: site.github, icon: Github, label: "GitHub", sub: "@Tejastarle" },
    { href: `tel:${site.phone.replace(/\s/g, "")}`, icon: Phone, label: "Phone", sub: site.phone },
    { href: site.resume, icon: Download, label: "Résumé", sub: "PDF, 1 page" },
  ];

  return (
    <section id="contact" aria-labelledby="contact-title" className="above-scene gutter pt-24 pb-14 lg:pt-36">
      <div className="shell">
        <h2 id="contact-title" className="display max-w-4xl text-[clamp(2.6rem,8vw,6rem)] text-paper">
          <SplitWords text="Let's build something solid." />
        </h2>

        <Reveal delay={0.15} y={14}>
          <p className="measure mt-6 text-lg leading-relaxed text-paper/80">{site.availability}</p>
        </Reveal>

        <Reveal delay={0.22} y={14}>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnetic>
              <a href={`mailto:${site.email}`} className="btn btn-primary group !px-6 text-base">
                {site.email}
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </Magnetic>
            <button onClick={copy} className="btn btn-ghost" aria-live="polite">
              {copied ? <Check className="h-4 w-4 text-jade" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy email"}
            </button>
            <button onClick={() => askAssistant()} className="btn btn-ghost">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Ask the assistant
            </button>
          </div>
        </Reveal>

        <Reveal delay={0.28} y={14}>
          <ul className="mt-14 grid border-t border-paper/10 sm:grid-cols-2 lg:grid-cols-4">
            {links.map(({ href, icon: Icon, label, sub }) => (
              <li key={label} className="border-b border-paper/10 lg:border-b-0">
                <a
                  href={href}
                  target={href.startsWith("http") || href.endsWith(".pdf") ? "_blank" : undefined}
                  rel="noopener me"
                  className="group flex items-center justify-between gap-4 py-5 pr-2"
                >
                  <span className="flex items-center gap-4">
                    <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold text-paper transition-colors group-hover:text-gold">{label}</span>
                      <span className="block text-sm text-dim">{sub}</span>
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-dim transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

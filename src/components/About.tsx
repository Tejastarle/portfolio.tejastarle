import Image from "next/image";
import SectionHeading from "./SectionHeading";
import { Reveal, Tilt } from "./motion";
import { focusAreas } from "@/content/resume";
import { site } from "@/lib/site";

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="above-scene gutter section">
      <div className="shell grid items-center gap-12 lg:grid-cols-[minmax(0,360px)_1fr] lg:gap-20">
        <Reveal className="w-full">
          <Tilt className="rounded-[1.25rem]">
            <div className="portrait-frame">
              <Image
                src="/images/tejas.webp"
                alt="Tejas Tarle, Backend Developer, Nashik, India"
                width={900}
                height={1200}
                sizes="(max-width: 1024px) 92vw, 360px"
                className="aspect-[5/4] w-full object-cover object-[50%_16%] sm:aspect-[4/5]"
              />
              <div
                className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-5"
                style={{ transform: "translateZ(36px)" }}
              >
                <div>
                  <div className="text-lg font-semibold text-paper">{site.name}</div>
                  <div className="text-sm text-paper/70">Backend Engineer, Agix International</div>
                </div>
                <div className="rounded-full border border-jade/40 bg-jade/10 px-3 py-1 text-xs font-medium text-jade">
                  Available
                </div>
              </div>
            </div>
          </Tilt>
        </Reveal>

        <div>
          <SectionHeading id="about-title" title="Backend engineer, now building AI agents." className="!mb-7" />
          <Reveal delay={0.08} y={16}>
            <div className="measure space-y-4 text-base leading-relaxed text-paper/80 sm:text-lg">
              <p>
                For 2+ years I&apos;ve built REST APIs and microservices in Java, Spring Boot and Node.js:
                authentication and RBAC, payment flows with webhook verification and reconciliation, and the
                CI/CD that ships them.
              </p>
              <p>
                At Agix International I built an AI marketing agent with tool calling, and the RAG pipelines
                that ground it in company data. I use Claude Code and OpenAI Codex to ship faster.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.14} y={16}>
            <ul className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {focusAreas.map(({ title, text }) => (
                <li key={title} className="border-t border-paper/10 pt-4">
                  <h3 className="font-semibold text-paper">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-paper/65">{text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

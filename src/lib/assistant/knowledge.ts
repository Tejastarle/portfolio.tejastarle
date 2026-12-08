import { caseStudies } from "@/content/caseStudies";
import { fallbackContent } from "@/content/fallback";
import { education, focusAreas, publication, skillGroups } from "@/content/resume";
import { faq } from "@/lib/faq";
import { site } from "@/lib/site";
import type { Certification, Experience, Project } from "@/lib/types";

/**
 * The assistant's knowledge base: the résumé and portfolio, cut into small
 * self-contained chunks. Retrieval (./retrieve.ts) finds the relevant ones
 * and the engine (./engine.ts) replies with the chunk's prepared `answer`,
 * or with a specific field (dates, stack, links) for project and role questions.
 *
 * Every fact here comes from src/lib/site.ts, src/content/* or Supabase, so
 * the assistant can never say something the page doesn't.
 */

export type Chunk = {
  id: string;
  /** What the chunk is about. Indexed for search. */
  title: string;
  /** Source label shown under answers, if different from the title. */
  label?: string;
  /** Plain facts: what retrieval searches. */
  text: string;
  /** Prepared markdown reply. Defaults to `text`. */
  answer?: string;
  /** Extra search terms that should lead here. */
  keywords?: string[];
};

const when = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : "present";

const range = (e: Experience) => `${when(e.start_date)} – ${when(e.end_date)}`;

export function buildKnowledge(
  projects: Project[] = fallbackContent.projects.filter((p) => p.published),
  experience: Experience[] = fallbackContent.experience,
  certifications: Certification[] = fallbackContent.certifications
): Chunk[] {
  const chunks: Chunk[] = [];
  const current = experience.find((e) => e.end_date === null) ?? experience[0];
  const currentCo = current?.company.replace(/\.$/, "");

  /* --- Identity, contact, availability ---------------------------- */

  chunks.push({
    id: "profile",
    title: "Profile",
    keywords: ["who", "tejas", "about", "introduce", "summary", "overview", "background", "yourself", "bio"],
    text: `${site.name}. ${site.jobTitle} based in ${site.location}. ${site.summary} Currently ${current?.role} at ${currentCo}.`,
    answer: `**${site.name}** is a Backend Developer in Nashik, India, currently ${current?.role} at ${currentCo}.\n\nHe has 2+ years of experience building REST APIs and microservices in Java, Spring Boot and Node.js, and he builds AI agents with retrieval-augmented generation (RAG). He has delivered 15+ client projects at 95% on-time, with strong experience in secure APIs, payment integrations and CI/CD.`,
  });

  chunks.push({
    id: "contact",
    title: "Contact",
    keywords: ["contact", "email", "mail", "phone", "call", "reach", "linkedin", "github", "number", "connect", "message", "resume", "cv", "download"],
    text: `Email: ${site.email}. Phone: ${site.phone}. LinkedIn: ${site.linkedin}. GitHub: ${site.github}. Résumé PDF: ${site.url}${site.resume}.`,
    answer: `You can reach Tejas at **${site.email}** or on ${site.phone}.\n\n- [LinkedIn](${site.linkedin})\n- [GitHub](${site.github})\n- [Résumé (PDF)](${site.resume})`,
  });

  chunks.push({
    id: "availability",
    title: "Availability",
    keywords: ["open", "available", "availability", "relocate", "relocation", "remote", "hiring", "looking", "roles", "job", "opportunity", "move", "location", "based", "where", "live", "notice", "join"],
    text: `${site.availability} Location: ${site.location}. Currently works remotely for ${site.employer}.`,
    answer: `Yes. Tejas is open to backend and AI engineering roles. He's based in Nashik, India, is open to relocation, and currently works remotely for Agix International.\n\nFor notice period or start dates, email him at **${site.email}**.`,
  });

  chunks.push({
    id: "compensation",
    title: "Compensation",
    keywords: ["salary", "ctc", "compensation", "pay", "package", "expected", "expectation", "rate", "lpa", "notice", "period"],
    text: "Salary expectations and notice period are not on the résumé. Tejas discusses these directly.",
    answer: `Salary expectations and notice period aren't on the résumé. Tejas is happy to discuss them directly: **${site.email}** or ${site.phone}.`,
  });

  /* --- AI work ----------------------------------------------------- */

  chunks.push({
    id: "ai",
    title: "AI agents and RAG",
    keywords: ["ai", "llm", "agent", "agents", "rag", "retrieval", "generation", "embeddings", "vector", "openai", "claude", "gpt", "genai", "generative", "prompt", "tool", "calling", "machine", "learning", "ml", "chatbot"],
    text: faq.find((f) => f.q.includes("AI agents"))!.a,
    answer: `Yes. At Agix International, Tejas built an **AI marketing agent**: an LLM-driven agent with tool calling that automates marketing workflows and calls internal backend services through REST APIs.\n\nHe also built the **RAG pipelines** behind it (document ingestion, chunking, embeddings and vector search) so the agent's answers are grounded in company data. He uses Claude Code and OpenAI Codex for AI-assisted development: code generation, refactoring, test writing and code review.`,
  });

  chunks.push({
    id: "assistant",
    title: "This assistant",
    keywords: ["assistant", "bot", "chatbot", "you", "work", "built", "how", "made", "powered", "model", "this"],
    text:
      "This chat runs on a small retrieval engine built into the portfolio, with no external AI service. Questions are corrected for typos, matched against chunks of Tejas's résumé with BM25 ranking, and answered from the best match. Follow-up questions remember the project or role being discussed.",
    answer:
      "I run on a small retrieval engine built into this portfolio, with no external AI service. Your question is corrected for typos, matched against sections of Tejas's résumé, and answered from the best match, so I only say what's on the résumé. I also remember which project or role we're talking about, so you can ask follow-ups like \"when was that?\".\n\nIt's a scaled-down cousin of the retrieval pipelines Tejas builds at Agix International.",
  });

  /* --- Experience -------------------------------------------------- */

  chunks.push({
    id: "experience",
    title: "Experience",
    keywords: ["experience", "career", "roles", "jobs", "worked", "companies", "history", "timeline", "years", "summarise", "summarize", "employment"],
    text: experience.map((e) => `${e.role} at ${e.company} (${range(e)}).`).join(" "),
    answer:
      `Tejas has 2+ years of experience across ${experience.length} roles:\n\n` +
      experience.map((e) => `- **${e.role}**, ${e.company} (${range(e)})`).join("\n") +
      `\n\nAsk about any of them for the details.`,
  });

  for (const e of experience) {
    chunks.push({
      id: `exp-${e.id}`,
      title: `${e.role}, ${e.company}`,
      keywords: [e.company, ...e.company.split(/\s+/), e.role, e.employment_type ?? "", e.end_date === null ? "current now present currently" : "previous"],
      text: `${e.role} at ${e.company}${e.location ? `, ${e.location}` : ""} (${range(e)}${e.employment_type ? `, ${e.employment_type}` : ""}). ${e.highlights.join(" ")}`,
      answer: `**${e.role}** at ${e.company} (${range(e)}${e.employment_type && e.employment_type !== "Full-time" ? `, ${e.employment_type.toLowerCase()}` : ""}):\n\n${e.highlights.map((h) => `- ${h}`).join("\n")}`,
    });
  }

  chunks.push({
    id: "leadership",
    title: "Leadership and delivery",
    keywords: ["lead", "led", "leader", "leadership", "team", "manage", "mentor", "review", "sprint", "agile", "scrum", "delivery", "deadline", "kpi", "impact", "achievements", "results", "metrics", "numbers"],
    text:
      "Promoted to Team Lead at Apex Infinity Tech; ran code reviews and sprint stand-ups, improving team KPI achievement by 40%. At Agix International, owns delivery for 15+ client projects (scoping, sprint planning, release) at 95% on-time, and introduced CI/CD and release SOPs that cut manual release effort by ~30%. At Baoiam, cut reported UX defects by 25%.",
    answer:
      "Yes. At **Apex Infinity Tech** Tejas was promoted to Team Lead; he ran code reviews and sprint stand-ups, and team KPI achievement rose **40%**.\n\nAt **Agix International** he owns delivery for 15+ client projects (scoping, sprint planning, release) at **95% on-time**, and the CI/CD and release SOPs he introduced cut manual release effort by about **30%**. Earlier, at Baoiam, he cut reported UX defects on a production Android app by **25%**.",
  });

  /* --- Projects ---------------------------------------------------- */

  const featured = projects.filter((p) => p.featured && caseStudies[p.slug]);
  chunks.push({
    id: "projects",
    title: "Projects",
    keywords: ["projects", "built", "portfolio", "work", "apps", "showcase", "best", "proud", "examples", "github", "repos"],
    text: projects.map((p) => `${p.title} (${p.year}): ${p.tagline}`).join(" "),
    answer:
      "Highlights from his work:\n\n" +
      featured.map((p) => `- **[${p.title}](/projects/${p.slug})**: ${p.tagline}`).join("\n") +
      `\n\nThere are ${projects.length - featured.length} more on the page, including Apex CRM, the Women Safety App and several Android and web apps.`,
  });

  for (const p of projects) {
    const cs = caseStudies[p.slug];
    chunks.push({
      id: `project-${p.slug}`,
      title: p.title,
      keywords: [p.title, ...p.title.split(/\s+/), p.slug, p.category, ...p.stack],
      text: `${p.title} (${p.year}, ${p.category}). ${p.tagline} ${p.body ?? ""} ${cs ? `Highlights: ${cs.points.join("; ")}.` : ""} Stack: ${p.stack.join(", ")}.${p.repo_url ? ` Source: ${p.repo_url}.` : ""}`,
      answer:
        `**${p.title}** (${p.year}): ${p.tagline}` +
        (cs ? `\n\n${cs.points.map((pt) => `- ${pt}`).join("\n")}` : p.body ? `\n\n${p.body.split("\n\n")[0]}` : "") +
        `\n\nStack: ${p.stack.join(", ")}.` +
        `\n\n[Read more](/projects/${p.slug})${p.repo_url ? ` or [view the source](${p.repo_url})` : ""}.`,
    });
  }

  chunks.push({
    id: "payments",
    title: "Payments",
    keywords: ["payment", "payments", "gateway", "gateways", "razorpay", "stripe", "paypal", "upi", "webhook", "webhooks", "refund", "reconciliation", "idempotency", "checkout", "fintech"],
    text: faq.find((f) => f.q.includes("payment"))!.a + " At Baoiam he owned Razorpay and Stripe integration in a production Android app: server-side order creation, signature verification, callbacks, and failure and retry handling. EcoKart uses an idempotent, webhook-driven order state machine.",
    answer:
      "Tejas has integrated **Razorpay, Stripe and PayPal**, plus UPI.\n\n- On **Merkmetryx** all three sit behind one internal payment interface, with signature and webhook verification, refunds, and reconciliation of pending and failed transactions.\n- On **EcoKart** he designed an idempotent, webhook-driven order state machine (created, paid, fulfilled, refunded) that prevents duplicate charges.\n- At **Baoiam** he owned Razorpay and Stripe in a production Android app: server-side order creation, signature verification, callbacks, and retry handling.",
  });

  /* --- Skills ------------------------------------------------------ */

  chunks.push({
    id: "skills",
    title: "Skills",
    keywords: ["skills", "stack", "tech", "technologies", "tools", "languages", "frameworks", "expertise", "strengths", "know"],
    text: skillGroups.map((g) => `${g.title}: ${g.items.join(", ")}.`).join(" "),
    answer: skillGroups
      .slice(0, 6)
      .map((g) => `- **${g.title}:** ${g.items.join(", ")}`)
      .join("\n"),
  });

  for (const g of skillGroups) {
    chunks.push({
      id: `skills-${g.title.toLowerCase().replace(/[^a-z]+/g, "-")}`,
      // Title without the word "skills", so "his skills?" finds the overview.
      title: g.title,
      label: `Skills: ${g.title}`,
      keywords: [g.title, ...g.items],
      text: `${g.title}: ${g.items.join(", ")}.`,
      answer: `**${g.title}:** ${g.items.join(", ")}.`,
    });
  }

  chunks.push({
    id: "security",
    title: "Security",
    keywords: ["security", "secure", "auth", "authentication", "authorization", "jwt", "oauth", "rbac", "otp", "owasp", "login", "spring security"],
    text: "Secure APIs with JWT, OAuth 2.0 and RBAC; OTP login with token refresh (Baoiam); Spring Security; OWASP Top 10. Built authentication and RBAC for the Agix corporate platform and Merkmetryx.",
    answer:
      "Security is a core part of Tejas's backend work: **JWT, OAuth 2.0 and role-based access control**, Spring Security and the OWASP Top 10.\n\nHe built authentication and RBAC for the Agix corporate platform and for Merkmetryx, and implemented OAuth and OTP login with token refresh in the Baoiam Android app.",
  });

  chunks.push({
    id: "devops",
    title: "Cloud and DevOps",
    keywords: ["devops", "cloud", "aws", "docker", "jenkins", "ci", "cd", "cicd", "deploy", "deployment", "linux", "nginx", "hosting", "pipeline", "release"],
    text: "AWS, Docker, Jenkins, CI/CD, Git, Linux, Nginx. Introduced CI/CD and release SOPs at Agix that cut manual release effort by ~30%. Deployed and managed 10+ live websites on Linux (hosting, DNS, SSL) at Faith Group.",
    answer:
      "Tejas works with **AWS, Docker, Jenkins, Git, Linux and Nginx**.\n\nAt Agix he introduced CI/CD and release SOPs that cut manual release effort by about 30%, and at Faith Group he deployed and managed 10+ live websites on Linux (hosting, DNS, SSL).",
  });

  chunks.push({
    id: "mobile",
    title: "Android and mobile",
    keywords: ["android", "android", "mobile", "app", "apps", "flutter", "kotlin", "firebase", "ios"],
    text: "Android Developer Intern at Baoiam Innovations: led a production Android app in Java. Women Safety App (Android, Firebase, GPS), published in IJARIIE. Also Flutter and Kotlin projects.",
    answer:
      "Before focusing on backend, Tejas led a **production Android app in Java** at Baoiam Innovations: screen architecture, backend API contracts, Razorpay and Stripe payments, OAuth and OTP login, and Firebase live sync and push notifications.\n\nHis **Women Safety App** (SOS alerts and live GPS tracking) was published in IJARIIE, and he has Flutter and Kotlin projects on GitHub.",
  });

  /* --- Education and credentials ----------------------------------- */

  chunks.push({
    id: "education",
    title: "Education",
    keywords: ["education", "degree", "college", "university", "btech", "b.tech", "graduate", "graduation", "study", "studied", "qualification"],
    text: `${education.degree}, ${education.school}, ${education.years}.`,
    answer: `Tejas holds a **${education.degree}** from ${education.school} (${education.years}).`,
  });

  chunks.push({
    id: "credentials",
    title: "Certifications and publication",
    keywords: ["certification", "certifications", "certified", "certificate", "oracle", "aicte", "publication", "paper", "research", "published", "ijariie"],
    text: `Certifications: ${certifications.map((c) => `${c.name} (${c.issuer})`).join("; ")}. Publication: ${publication.title}, ${publication.venue}. ${publication.note}`,
    answer:
      `**Certifications:** ${certifications.map((c) => c.name).join("; ")}.\n\n` +
      `**Publication:** ${publication.title}, ${publication.venue}. ${publication.note}`,
  });

  chunks.push({
    id: "why",
    title: "Why Tejas",
    keywords: ["why", "hire", "hiring", "fit", "strength", "strengths", "unique", "different", "value", "should", "recommend", "strong", "stand", "out"],
    text: focusAreas.map((f) => `${f.title}: ${f.text}`).join(" "),
    answer:
      "In short, Tejas pairs production backend experience with hands-on AI work:\n\n" +
      focusAreas.map((f) => `- **${f.title}**: ${f.text}`).join("\n") +
      "\n\nHe also has a delivery record: 15+ client projects at 95% on-time.",
  });

  return chunks;
}

/** Every skill name on the résumé, for "does he know X?" questions. */
export const allSkills: { name: string; group: string }[] = skillGroups.flatMap((g) =>
  g.items.map((name) => ({ name, group: g.title }))
);

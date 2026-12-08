/**
 * Single source of truth for identity, SEO copy and contact details.
 * Metadata, JSON-LD, the OG image, llms.txt and the page itself all read
 * from here, so search engines see one consistent entity.
 */

const PRODUCTION_URL = "https://portfolio-tejastarle-eta.vercel.app";

/**
 * Resolve the canonical origin defensively.
 *
 * Order: NEXT_PUBLIC_SITE_URL (set this when you move to a custom domain)
 * → Vercel's production hostname → the known production URL.
 * A malformed value would break `metadataBase` at build time, so anything
 * unexpected is normalised or discarded.
 */
function resolveSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/^["']|["']$/g, "") ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (!raw) return PRODUCTION_URL;

  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(candidate).origin;
  } catch {
    console.warn(`[site] Invalid site URL "${raw}", using ${PRODUCTION_URL}.`);
    return PRODUCTION_URL;
  }
}

export const site = {
  name: "Tejas Tarle",
  givenName: "Tejas",
  familyName: "Tarle",
  jobTitle: "Backend Developer",
  role: "Backend Developer · Java, Spring Boot, Node.js, AI Agents",
  /** Hero line. One sentence: what he builds and the standard he holds it to. */
  headline: "I build backend services and AI agents that hold up in production.",
  pitch:
    "Java, Spring Boot and Node.js microservices, secure APIs, payment integrations, and LLM agents grounded with RAG.",
  /** ≤160 chars — used as the meta description. */
  description:
    "Tejas Tarle is a Backend Developer in Nashik, India, building Java, Spring Boot and Node.js microservices, payment integrations and AI agents with RAG.",
  /** Longer form for structured data, llms.txt and the assistant. */
  summary:
    "Backend Developer with 2+ years of experience building REST APIs and microservices in Java, Spring Boot and Node.js, with hands-on experience building AI agents and retrieval-augmented generation (RAG) pipelines. Built an AI marketing agent at Agix International and uses AI coding tools (Claude Code, OpenAI Codex) to ship faster. Delivered 15+ client projects at 95% on-time, with strong experience in secure APIs (JWT, OAuth 2.0, RBAC), payment integrations (Razorpay, Stripe, PayPal) and CI/CD.",
  employer: "Agix International Pvt. Ltd.",
  location: "Nashik, Maharashtra, India",
  locality: "Nashik",
  region: "Maharashtra",
  country: "IN",
  availability: "Open to backend and AI engineering roles. Based in Nashik, open to relocation.",
  email: "mh15tejas@gmail.com",
  phone: "+91 93564 89327",
  github: "https://github.com/Tejastarle",
  linkedin: "https://www.linkedin.com/in/tejas-tarle-924300230/",
  resume: "/resume.pdf",
  url: resolveSiteUrl(),

  /** Search verification tokens (Google Search Console, Bing Webmaster). */
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || undefined,
  },

  keywords: [
    "Tejas Tarle",
    "Tejas Tarle Backend Developer",
    "Tejas Tarle Portfolio",
    "Backend Developer India",
    "Backend Developer Nashik",
    "Java Spring Boot Developer",
    "Spring Boot Microservices",
    "Node.js Backend Developer",
    "AI Agent Developer",
    "RAG Pipeline Developer",
    "LLM Integration",
    "REST API Developer",
    "Payment Gateway Integration",
    "Razorpay Stripe PayPal Integration",
    "Apache Kafka",
  ],

  /** Skills for Person.knowsAbout — keep in step with src/content/resume.ts. */
  knowsAbout: [
    "Java",
    "Spring Boot",
    "Spring Security",
    "Spring Data JPA",
    "Hibernate",
    "Microservices",
    "REST API Design",
    "Node.js",
    "Express.js",
    "AI Agents",
    "Retrieval-Augmented Generation",
    "LLM Integration",
    "Tool Calling",
    "Vector Search",
    "Apache Kafka",
    "JWT",
    "OAuth 2.0",
    "Role-Based Access Control",
    "MySQL",
    "PostgreSQL",
    "MongoDB",
    "AWS",
    "Docker",
    "Jenkins",
    "CI/CD",
    "Payment Gateway Integration",
    "Razorpay",
    "Stripe",
    "PayPal",
    "System Design",
  ],

  metrics: [
    { value: 2, suffix: "+", label: "years building backends" },
    { value: 15, suffix: "+", label: "client projects delivered" },
    { value: 95, suffix: "%", label: "on-time delivery" },
    { value: 3, suffix: "", label: "payment gateways integrated" },
  ],
} as const;

export type Site = typeof site;

/**
 * Résumé facts that are not stored in Supabase: skills, focus areas,
 * education, publication. The Skills section, JSON-LD and the portfolio
 * assistant all read from here, so they never disagree.
 *
 * Source: public/resume.pdf (Tejas_Tarle_2026).
 */

export type SkillGroup = { title: string; items: string[] };

export const skillGroups: SkillGroup[] = [
  {
    title: "AI and LLM",
    items: [
      "AI agents",
      "RAG",
      "LLM integration",
      "Tool calling",
      "Prompt engineering",
      "Embeddings",
      "Vector search",
      "Claude Code",
      "OpenAI Codex",
    ],
  },
  {
    title: "Backend",
    items: [
      "Java",
      "Spring Boot",
      "Spring Security",
      "Spring Data JPA",
      "Hibernate",
      "Node.js",
      "Express.js",
      "Microservices",
      "REST APIs",
    ],
  },
  {
    title: "Security and messaging",
    items: ["Apache Kafka", "JWT", "OAuth 2.0", "RBAC", "OTP authentication", "OWASP Top 10"],
  },
  {
    title: "Data",
    items: ["MySQL", "PostgreSQL", "MongoDB", "Firebase", "Schema design", "Indexing", "Query optimisation"],
  },
  {
    title: "Payments",
    items: ["Razorpay", "Stripe", "PayPal", "UPI", "Webhooks", "Idempotency", "Reconciliation"],
  },
  {
    title: "Cloud and DevOps",
    items: ["AWS", "Docker", "Jenkins", "CI/CD", "Git", "Linux", "Nginx"],
  },
  {
    title: "Testing and practice",
    items: ["JUnit", "Mockito", "Postman", "Jira", "Agile / Scrum", "Code review", "System design"],
  },
  { title: "Also", items: ["JavaScript (ES6+)", "SQL", "ReactJS", "Android (Java)", "Flutter"] },
];

/** The four things he is hired for. Shown in About. */
export const focusAreas: { title: string; text: string }[] = [
  {
    title: "AI agents and RAG",
    text: "LLM agents with tool calling, grounded in company data through ingestion, embeddings and vector search.",
  },
  {
    title: "APIs and microservices",
    text: "Spring Boot and Node.js services with clear contracts, tests and CI/CD.",
  },
  {
    title: "Security",
    text: "JWT, OAuth 2.0, OTP login, role-based access and the OWASP Top 10.",
  },
  {
    title: "Payments",
    text: "Razorpay, Stripe, PayPal and UPI, with webhook verification, idempotency and reconciliation.",
  },
];

export const education = {
  degree: "B.Tech, Computer Science and Engineering",
  school: "D.Y. Patil Technical Campus, Shivaji University, Kolhapur",
  years: "2021 – 2025",
};

export const publication = {
  title: "Women Safety Application",
  venue: "IJARIIE, Vol. 11, 2025",
  note: "Android SOS alerts and live GPS tracking.",
};

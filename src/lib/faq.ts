import { site } from "@/lib/site";

/**
 * Common questions about Tejas. Feeds /llms.txt and the portfolio
 * assistant's knowledge base (src/lib/assistant/knowledge.ts).
 */
export const faq: { q: string; a: string }[] = [
  {
    q: "Who is Tejas Tarle?",
    a: "Tejas Tarle is a Backend Developer based in Nashik, Maharashtra, India. He builds REST APIs and microservices in Java, Spring Boot and Node.js, and AI agents with retrieval-augmented generation (RAG). He works as a Backend Engineer at Agix International Pvt. Ltd. and holds a B.Tech in Computer Science and Engineering from D.Y. Patil Technical Campus, Shivaji University.",
  },
  {
    q: "What is Tejas Tarle's tech stack?",
    a: "Java, Spring Boot, Spring Security, Spring Data JPA and Hibernate, alongside Node.js and Express. AI agents, RAG, tool calling, embeddings and vector search on the AI side. Apache Kafka for messaging; MySQL, PostgreSQL and MongoDB for data; AWS, Docker, Jenkins and CI/CD for delivery; JUnit, Mockito and Postman for testing.",
  },
  {
    q: "Has Tejas Tarle built AI agents or RAG systems?",
    a: "Yes. At Agix International he built an AI marketing agent: an LLM-driven agent with tool calling that automates marketing workflows and talks to internal backend services through REST APIs. He also built RAG pipelines (document ingestion, chunking, embeddings and vector search) that ground LLM answers in company data, and uses Claude Code and OpenAI Codex for AI-assisted development.",
  },
  {
    q: "Which payment gateways has Tejas Tarle integrated?",
    a: "Razorpay, Stripe and PayPal, plus UPI. The work covers server-side order creation, signature and webhook verification, idempotent retries, refunds, and reconciliation of pending and failed transactions. On Merkmetryx, all three providers sit behind one internal payment interface.",
  },
  {
    q: "What has Tejas Tarle built?",
    a: "Merkmetryx, a market research and analytics platform with three payment gateways; EcoKart, an e-commerce platform with an idempotent, webhook-driven order state machine; Apex CRM, a client and sales management backend; and an AI marketing agent with RAG at Agix International. In total, 15+ client projects delivered at 95% on-time.",
  },
  {
    q: "Is Tejas Tarle open to new roles?",
    a: `Yes. He is open to backend and AI engineering roles, and to relocation from Nashik. Reach him at ${site.email}, on ${site.phone}, or on LinkedIn.`,
  },
];

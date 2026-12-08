/**
 * Presentation layer for featured work, keyed by project slug.
 * Lives in code (not Supabase) because it drives layout: the request
 * flow diagram on each card and the key-point list.
 */

export type CaseStudy = {
  role: string;
  points: string[];
  /** Left-to-right request flow, rendered as an animated pipeline. */
  flow: string[];
  stat: { value: string; label: string };
};

export const caseStudies: Record<string, CaseStudy> = {
  "ai-marketing-agent": {
    role: "AI engineering, Agix International",
    points: [
      "LLM-driven agent with tool calling",
      "Automates marketing workflows",
      "RAG: ingestion, chunking, embeddings, vector search",
      "Integrated with internal services over REST",
    ],
    flow: ["Request", "Agent", "Retrieval", "Tool calls", "Internal APIs"],
    stat: { value: "RAG", label: "answers grounded in company data" },
  },
  merkmetryx: {
    role: "Backend architecture",
    points: [
      "REST APIs, auth and RBAC",
      "Survey ingestion pipeline and automated reports",
      "Razorpay, Stripe and PayPal behind one interface",
      "Webhook verification, refunds and reconciliation",
    ],
    flow: ["Client", "API", "Payment layer", "Gateways", "Ledger"],
    stat: { value: "3", label: "gateways, one interface" },
  },
  ecokart: {
    role: "Order and payment services",
    points: [
      "Catalogue, cart, order and checkout services",
      "Order state machine: created → paid → fulfilled → refunded",
      "Idempotent webhook updates to prevent duplicate charges",
    ],
    flow: ["Cart", "Order", "Payment", "Webhook", "Fulfil"],
    stat: { value: "4", label: "order states, idempotent updates" },
  },
  "apex-crm": {
    role: "End-to-end backend",
    points: [
      "Schema design through deployment and handover",
      "Lead pipeline, customer records, activity tracking",
      "Role-based dashboards",
    ],
    flow: ["Lead", "Pipeline", "Customer", "Dashboard"],
    stat: { value: "E2E", label: "delivery, solo" },
  },
};

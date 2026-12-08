import { answer, buildKb, type ChatMessage, type Kb } from "@/lib/assistant/engine";
import { rateLimit } from "@/lib/assistant/rate-limit";
import { getCertifications, getExperience, getProjects } from "@/lib/data";
import { site } from "@/lib/site";

/**
 * POST /api/chat  { messages: [{ role, content }] }
 *
 * Answers questions about Tejas with the portfolio's own engine
 * (src/lib/assistant/engine.ts). No external AI service, no API keys.
 * Returns plain text; the `x-assistant-sources` header lists the résumé
 * sections used.
 */

export const dynamic = "force-dynamic";

const MAX_MESSAGES = 12;
const MAX_CHARS = 600;

// Rebuilt at most every 10 minutes, so admin edits in Supabase reach the
// assistant without a redeploy.
let cache: { kb: Kb; at: number } | null = null;
async function knowledge() {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000) return cache.kb;
  const [projects, experience, certifications] = await Promise.all([getProjects(), getExperience(), getCertifications()]);
  cache = { kb: buildKb(projects, experience, certifications), at: Date.now() };
  return cache.kb;
}

function parse(body: unknown): ChatMessage[] | null {
  if (!body || typeof body !== "object" || !Array.isArray((body as { messages?: unknown }).messages)) return null;
  const list = (body as { messages: unknown[] }).messages
    .filter(
      (m): m is ChatMessage =>
        !!m &&
        typeof m === "object" &&
        ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") &&
        typeof (m as ChatMessage).content === "string" &&
        (m as ChatMessage).content.trim().length > 0
    )
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!list.length || list.at(-1)!.role !== "user") return null;
  return list;
}

const text = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...extra },
  });

export async function POST(req: Request) {
  // Only this site's pages may call the endpoint.
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return text("Forbidden", 403);
    } catch {
      return text("Forbidden", 403);
    }
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const limit = rateLimit(ip);
  if (!limit.ok) {
    return text(
      `You've asked a lot of questions in a short time. Try again in a few minutes, or email Tejas at ${site.email}.`,
      429,
      { "retry-after": String(limit.retryAfter) }
    );
  }

  let messages: ChatMessage[] | null = null;
  try {
    messages = parse(await req.json());
  } catch {
    messages = null;
  }
  if (!messages) return text("Send { messages: [{ role: 'user', content: '...' }] }.", 400);

  const reply = answer(messages, await knowledge());
  return text(reply.text, 200, {
    "x-assistant-sources": encodeURIComponent(JSON.stringify(reply.sources)),
  });
}

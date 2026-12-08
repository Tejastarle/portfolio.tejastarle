/**
 * Best-effort, in-memory sliding-window limiter per client IP. On
 * serverless it is per instance, which is still enough to stop a single
 * visitor from running up the LLM bill. Swap for Upstash/Redis if the site
 * ever needs a hard global limit.
 */

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = Number(process.env.CHAT_RATE_LIMIT) || 25;
const hits = new Map<string, number[]>();

export function rateLimit(ip: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return { ok: false, retryAfter: Math.ceil((WINDOW_MS - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(ip, recent);

  // Keep the map from growing without bound on long-lived instances.
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (!times.some((t) => now - t < WINDOW_MS)) hits.delete(key);
  }
  return { ok: true, retryAfter: 0 };
}

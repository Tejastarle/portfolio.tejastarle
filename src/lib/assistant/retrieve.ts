import type { Chunk } from "./knowledge";

/**
 * Lexical retrieval (BM25) over the knowledge chunks, with synonym
 * expansion and typo correction. The corpus is a few dozen short chunks, so
 * this runs in well under a millisecond and needs no embeddings API, no
 * vector store and no cold start.
 */

/** Damerau-Levenshtein distance (optimal string alignment), capped early. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** Allowed typos for a word of this length. */
export const tolerance = (len: number) => (len >= 8 ? 2 : len >= 4 ? 1 : 0);

const STOP = new Set(
  "a an and are as at be been but by can could did do does for from had has have he her him his how i if in into is it its me my of on or our she so than that the their them then there these they this those to us was we were what when where which whom will with would you your tell about please give show list any some much many just also tejas tarle".split(
    " "
  )
);

/** Query-side synonyms: words people use → words the résumé uses. */
const SYNONYMS: Record<string, string[]> = {
  ai: ["llm", "agent", "rag"],
  genai: ["llm", "agent", "rag"],
  gpt: ["llm", "openai"],
  chatgpt: ["llm", "openai"],
  ml: ["ai", "llm"],
  rag: ["retrieval", "embedding", "vector"],
  pay: ["payment"],
  gateway: ["payment"],
  cv: ["resume"],
  resume: ["contact", "pdf"],
  hire: ["fit", "strength"],
  hiring: ["available", "open"],
  relocate: ["relocation"],
  remote: ["relocation", "available"],
  job: ["role", "experience"],
  jobs: ["role", "experience"],
  company: ["experience"],
  companies: ["experience"],
  work: ["experience", "project"],
  current: ["present"],
  currently: ["present"],
  now: ["present"],
  college: ["education", "degree"],
  university: ["education", "degree"],
  degree: ["education"],
  cert: ["certification"],
  certs: ["certification"],
  stack: ["skill"],
  tech: ["skill"],
  technologies: ["skill"],
  spring: ["java", "boot"],
  node: ["nodejs", "express"],
  db: ["database", "mysql", "postgresql", "mongodb"],
  database: ["mysql", "postgresql", "mongodb", "data"],
  databases: ["mysql", "postgresql", "mongodb", "data"],
  sql: ["mysql", "postgresql"],
  auth: ["authentication", "security"],
  login: ["authentication", "otp"],
  deploy: ["devops", "deployment"],
  cloud: ["aws", "devops"],
  lead: ["leadership", "team"],
  achievement: ["impact", "kpi"],
  achievements: ["impact", "kpi"],
  mobile: ["android"],
  android: ["mobile"],
  led: ["leadership", "lead"],
  app: ["android"],
  email: ["contact"],
  phone: ["contact"],
  linkedin: ["contact"],
  salary: ["compensation"],
  ctc: ["compensation"],
};

/** Cheap stemmer: enough to match "payments"/"payment", "agents"/"agent". */
function stem(t: string) {
  if (t.length > 5 && t.endsWith("ing")) return t.slice(0, -3);
  if (t.length > 4 && t.endsWith("ies")) return t.slice(0, -3) + "y";
  if (t.length > 4 && t.endsWith("es") && !t.endsWith("ses")) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/node\.js/g, "nodejs")
    .replace(/express\.js/g, "express")
    .replace(/b\.tech/g, "btech")
    .replace(/ci\/cd/g, "cicd")
    .replace(/[^a-z0-9+#]+/g, " ")
    .split(" ")
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map(stem);
}

function expand(tokens: string[]): string[] {
  const out = [...tokens];
  for (const t of tokens) for (const s of SYNONYMS[t] ?? []) out.push(stem(s));
  return out;
}

type Indexed = { chunk: Chunk; tf: Map<string, number>; len: number };

export type Index = { docs: Indexed[]; df: Map<string, number>; avg: number };

export function buildIndex(chunks: Chunk[]): Index {
  const docs = chunks.map((chunk) => {
    // Title and keywords count double: they say what the chunk is *about*.
    const tokens = [
      ...tokenize(chunk.title),
      ...tokenize(chunk.title),
      ...tokenize((chunk.keywords ?? []).join(" ")),
      ...tokenize((chunk.keywords ?? []).join(" ")),
      ...tokenize(chunk.text),
    ];
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { chunk, tf, len: tokens.length };
  });
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const avg = docs.reduce((s, d) => s + d.len, 0) / Math.max(docs.length, 1);
  return { docs, df, avg };
}

export type Hit = { chunk: Chunk; score: number };

/** Replaces unknown words with the closest known one ("paymnet" → "payment"). */
export function correct(tokens: string[], vocab: Map<string, number>): string[] {
  return tokens.map((t) => {
    if (vocab.has(t) || SYNONYMS[t]) return t;
    const tol = tolerance(t.length);
    if (!tol) return t;
    let best = t;
    let bestD = tol + 1;
    let bestF = 0;
    for (const [w, f] of vocab) {
      if (w.length < 3 || Math.abs(w.length - t.length) > tol) continue;
      const dist = distance(t, w, tol);
      if (dist < bestD || (dist === bestD && f > bestF)) {
        best = w;
        bestD = dist;
        bestF = f;
      }
    }
    return bestD <= tol ? best : t;
  });
}

export function search(index: Index, query: string, k = 5): Hit[] {
  const q = [...new Set(expand(correct(tokenize(query), index.df)))];
  if (!q.length) return [];
  const N = index.docs.length;
  const k1 = 1.4;
  const b = 0.6;

  return index.docs
    .map(({ chunk, tf, len }) => {
      let score = 0;
      for (const t of q) {
        const f = tf.get(t);
        if (!f) continue;
        const n = index.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        score += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * len) / index.avg));
      }
      return { chunk, score };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

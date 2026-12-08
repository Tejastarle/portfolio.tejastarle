import { allSkills, buildKnowledge, type Chunk } from "./knowledge";
import { buildIndex, distance, search, tokenize, tolerance, type Hit, type Index } from "./retrieve";
import { caseStudies } from "@/content/caseStudies";
import { fallbackContent } from "@/content/fallback";
import { site } from "@/lib/site";
import type { Certification, Experience, Project } from "@/lib/types";

/**
 * The portfolio assistant's own answer engine. No external AI service:
 * everything runs here, on the server or in the browser, from the résumé.
 *
 *   message ─▶ split into questions ─▶ for each question:
 *     1. small talk           (hi, thanks, bye, who are you)
 *     2. entity + field       ("EcoKart stack?", "how long at Agix?", "its GitHub?")
 *     3. follow-up memory     ("when was that?" → the project/role last discussed)
 *     4. counts               ("how many years / projects / companies?")
 *     5. skill check          ("does he know Kafka?", with typo tolerance)
 *     6. BM25 retrieval       (typo-corrected, synonym-expanded) ─▶ prepared answer
 *     7. honest fallback      (with the closest topics as suggestions)
 */

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type Reply = { text: string; sources: string[] };

export type Kb = {
  chunks: Chunk[];
  index: Index;
  projects: Project[];
  experience: Experience[];
};

export function buildKb(
  projects: Project[] = fallbackContent.projects.filter((p) => p.published),
  experience: Experience[] = fallbackContent.experience,
  certifications: Certification[] = fallbackContent.certifications
): Kb {
  const chunks = buildKnowledge(projects, experience, certifications);
  return { chunks, index: buildIndex(chunks), projects, experience };
}

const MIN_SCORE = 2.2;

/* ------------------------------------------------------------------ */
/* Patterns                                                            */
/* ------------------------------------------------------------------ */

const GREETING = /^(hi+|hello+|hey+|hiya|yo|namaste|hola|good (morning|afternoon|evening)|greetings)\b/i;
const THANKS = /^(thanks|thank you|thx|ty|great|awesome|cool|nice|ok|okay|perfect|got it|helpful)\b/i;
const BYE = /^(bye|goodbye|see you|cya|that'?s all)\b/i;
const FOLLOW_UP = /^(more|tell me more|go on|details|elaborate|expand|what else|anything else)\b/i;
const PRONOUN = /\b(it|its|that|this|there|they|them|the project|that project|this project|that role|that job|that company)\b/i;

const ASK_WHEN = /\b(when|what year|which year|how long|duration|dates?|since|period|tenure|started|joined|left)\b/i;
const ASK_STACK = /\b(stack|tech|technolog\w*|built with|made with|language|framework|tools?|uses?|used)\b/i;
const ASK_LINK = /\b(link|url|github|repo|repository|source|code|demo|live|website|see it|view it)\b/i;
const ASK_WHAT = /\b(what|describe|explain|about|details?|overview|summary|tell)\b/i;
const ASK_COUNT = /\bhow many\b|\bnumber of\b|\bcount\b/i;

const SKILL_Q =
  /\b(know|knows|use|uses|used|using|experience (?:with|in|on)|worked (?:with|on)|familiar with|proficient in|skilled in|good at|work with|have)\s+(.+?)\??$/i;

/** Short names people type for skills listed under longer names. */
const ALIASES: Record<string, string> = {
  kafka: "Apache Kafka",
  spring: "Spring Boot",
  springboot: "Spring Boot",
  node: "Node.js",
  nodejs: "Node.js",
  express: "Express.js",
  react: "ReactJS",
  reactjs: "ReactJS",
  postgres: "PostgreSQL",
  mongo: "MongoDB",
  jpa: "Spring Data JPA",
  oauth: "OAuth 2.0",
  oauth2: "OAuth 2.0",
  llm: "LLM integration",
  llms: "LLM integration",
  embeddings: "Embeddings",
  codex: "OpenAI Codex",
  javascript: "JavaScript (ES6+)",
  js: "JavaScript (ES6+)",
  android: "Android (Java)",
  owasp: "OWASP Top 10",
  scrum: "Agile / Scrum",
  agile: "Agile / Scrum",
  rag: "RAG",
  aws: "AWS",
  docker: "Docker",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").trim().split(/\s+/).filter(Boolean);
const norm = (s: string) => ` ${words(s).join(" ")} `;

/** True if every word of `name` appears in `text`, allowing small typos. */
function mentions(text: string, name: string) {
  const t = words(text);
  const n = words(name).filter((w) => w.length > 1 && !["pvt", "ltd", "the", "inc"].includes(w));
  if (!n.length) return false;
  return n.every((w) => t.some((x) => x === w || (w.length >= 4 && distance(x, w, tolerance(w.length)) <= tolerance(w.length))));
}

const month = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : "present";

function duration(start: string, end: string | null) {
  const a = new Date(start);
  const b = end ? new Date(end) : new Date();
  const m = Math.max(1, (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth());
  if (m < 12) return `${m} month${m === 1 ? "" : "s"}`;
  const y = Math.floor(m / 12);
  const r = m % 12;
  return r ? `${y} year${y > 1 ? "s" : ""} ${r} month${r > 1 ? "s" : ""}` : `about ${y} year${y > 1 ? "s" : ""}`;
}

const label = (c: Chunk) => (c.label ?? c.title).replace(/\s+Pvt\.?\s*Ltd\.?/i, "");
const shortCo = (c: string) => c.replace(/\s+Pvt\.?\s*Ltd\.?$/i, "").trim();

/* ------------------------------------------------------------------ */
/* Entities                                                            */
/* ------------------------------------------------------------------ */

type Entity = { kind: "project"; project: Project } | { kind: "role"; job: Experience };

const WORK_CONTEXT = /\b(at|work|worked|working|job|role|intern|internship|company|join|joined|employ\w*|position|team)\b/i;

function findEntity(text: string, kb: Kb): Entity | null {
  // Longest names first so "Baoiam Official" wins over "Baoiam App".
  const projects = [...kb.projects].sort((a, b) => b.title.length - a.title.length);
  const project = projects.find((p) => mentions(text, p.title) || norm(text).includes(` ${p.slug.replace(/-/g, " ")} `));
  const job = kb.experience.find((e) => {
    const company = shortCo(e.company);
    return mentions(text, company) || mentions(text, company.split(" ")[0]);
  });
  // "What did he do at Baoiam?" is about the job, not the Baoiam App project.
  if (job && (!project || WORK_CONTEXT.test(text))) return { kind: "role", job };
  if (project) return { kind: "project", project };
  if (/\b(current|now|present|currently|latest)\b.*\b(job|role|company|work|position)\b|\bwhere does he work\b/i.test(text)) {
    const current = kb.experience.find((e) => e.end_date === null);
    if (current) return { kind: "role", job: current };
  }
  return null;
}

/** The project or role the conversation is currently about. */
function lastEntity(history: ChatMessage[], kb: Kb): Entity | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const found = findEntity(history[i].content, kb);
    if (found) return found;
  }
  return null;
}

function entityAnswer(e: Entity, q: string, kb: Kb): Reply {
  if (e.kind === "project") {
    const p = e.project;
    const cs = caseStudies[p.slug];
    if (ASK_LINK.test(q)) {
      const links = [
        `- [Case study on this site](/projects/${p.slug})`,
        p.repo_url ? `- [Source on GitHub](${p.repo_url})` : null,
        p.live_url ? `- [Live site](${p.live_url})` : null,
      ].filter(Boolean);
      const note = p.repo_url ? "" : "\n\nThe code isn't public, so there's no GitHub link.";
      return { text: `**${p.title}** links:\n\n${links.join("\n")}${note}`, sources: [p.title] };
    }
    if (ASK_STACK.test(q) && !ASK_WHAT.test(q.replace(/\bwhat\b/i, ""))) {
      return { text: `**${p.title}** was built with ${p.stack.join(", ")}.`, sources: [p.title] };
    }
    if (ASK_WHEN.test(q)) {
      return { text: `**${p.title}** is from ${p.year}. ${p.tagline}`, sources: [p.title] };
    }
    const chunk = kb.chunks.find((c) => c.id === `project-${p.slug}`);
    return { text: chunk?.answer ?? `**${p.title}**: ${p.tagline}${cs ? "" : ""}`, sources: [p.title] };
  }

  const j = e.job;
  const title = `${j.role}, ${shortCo(j.company)}`;
  if (ASK_WHEN.test(q)) {
    const span = `${month(j.start_date)} – ${month(j.end_date)}`;
    return {
      text: `Tejas ${j.end_date ? "was" : "has been"} **${j.role}** at ${shortCo(j.company)} from ${span} (${duration(j.start_date, j.end_date)}${j.end_date ? "" : " so far"}).`,
      sources: [title],
    };
  }
  if (ASK_STACK.test(q)) {
    const text = j.highlights.join(" ").toLowerCase();
    const used = allSkills.filter((s) => text.includes(s.name.replace(/\(.*?\)/g, "").trim().toLowerCase())).map((s) => s.name);
    const extra = ["React", "Express", "Firebase", "Java", "Linux"].filter((t) => text.includes(t.toLowerCase()) && !used.some((u) => u.toLowerCase().includes(t.toLowerCase())));
    const list = [...new Set([...used, ...extra])];
    if (list.length) return { text: `At ${shortCo(j.company)}, the résumé mentions: ${list.join(", ")}.`, sources: [title] };
  }
  const chunk = kb.chunks.find((c) => c.id === `exp-${j.id}`);
  return { text: chunk?.answer ?? `**${j.role}** at ${j.company}.`, sources: [title] };
}

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

function findSkills(question: string) {
  const q = norm(question);
  const qWords = words(question);
  const found = new Map<string, string>();
  for (const s of allSkills) {
    const n = norm(s.name.replace(/\(.*?\)/g, ""));
    if (n.trim().length > 1 && q.includes(n)) found.set(s.name, s.group);
  }
  for (const [alias, name] of Object.entries(ALIASES)) {
    const hit = qWords.some((w) => w === alias || (alias.length >= 5 && distance(w, alias, 1) <= 1));
    if (hit) {
      const s = allSkills.find((x) => x.name === name);
      if (s) found.set(s.name, s.group);
    }
  }
  return [...found].map(([name, group]) => ({ name, group }));
}

function usedIn(skill: string, kb: Kb) {
  const needle = skill.replace(/\(.*?\)/g, "").trim().toLowerCase();
  return kb.chunks
    .filter((c) => (c.id.startsWith("exp-") || c.id.startsWith("project-")) && c.text.toLowerCase().includes(needle))
    .map((c) => c.title.replace(/\s+Pvt\.?\s*Ltd\.?/i, ""))
    .slice(0, 3);
}

function skillAnswer(q: string, kb: Kb): Reply | null {
  const m = q.match(SKILL_Q);
  if (!m) return null;
  const skills = findSkills(q);
  if (skills.length) {
    const lines = skills.slice(0, 4).map(({ name, group }) => {
      const where = usedIn(name, kb);
      return `- **${name}** (${group})${where.length ? `: used at ${where.join(", ")}` : ""}`;
    });
    return { text: `Yes, that's on Tejas's résumé:\n\n${lines.join("\n")}`, sources: ["Skills"] };
  }
  const subject = m[2]
    .replace(/^(any|some|the|a|an)\s+/i, "")
    .replace(/^(experience|knowledge|skills?|exposure)\s+(with|in|of|on|to)\s+/i, "")
    .replace(/^(any|some|the|a|an)\s+/i, "")
    .trim();
  const hits = search(kb.index, subject, 1);
  if (subject && subject.split(/\s+/).length <= 3 && (!hits[0] || hits[0].score < MIN_SCORE)) {
    return {
      text: `**${subject}** isn't listed on Tejas's résumé. His core stack is Java, Spring Boot and Node.js, with AI agents and RAG on top. If it matters for your role, ask him directly at **${site.email}**.`,
      sources: ["Skills"],
    };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Counts                                                              */
/* ------------------------------------------------------------------ */

function countAnswer(q: string, kb: Kb): Reply | null {
  if (!ASK_COUNT.test(q) && !/\bhow (long|much experience)\b/i.test(q)) return null;
  if (/\b(year|experience|long)\b/i.test(q) && !/\b(at|in|with)\s+\w/i.test(q.replace(/how much experience/i, ""))) {
    const first = [...kb.experience].sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
    return {
      text: `Tejas has **2+ years** of professional experience, starting in ${month(first.start_date)}, across ${kb.experience.length} roles. His current role at ${shortCo(kb.experience.find((e) => !e.end_date)?.company ?? site.employer)} began in ${month(kb.experience.find((e) => !e.end_date)?.start_date ?? null)}.`,
      sources: ["Experience"],
    };
  }
  if (/\bproject/i.test(q)) {
    return {
      text: `He has delivered **15+ client projects** at 95% on-time. This site shows ${kb.projects.length} of his projects, ${kb.projects.filter((p) => p.featured).length} of them as featured case studies.`,
      sources: ["Projects"],
    };
  }
  if (/\b(compan|role|job|employer)/i.test(q)) {
    return {
      text: `${kb.experience.length} roles at ${kb.experience.length} companies: ${kb.experience.map((e) => shortCo(e.company)).join(", ")}.`,
      sources: ["Experience"],
    };
  }
  if (/\b(gateway|payment)/i.test(q)) {
    return { text: "**3 payment gateways**: Razorpay, Stripe and PayPal, plus UPI.", sources: ["Payments"] };
  }
  if (/\b(skill|technolog|tool)/i.test(q)) {
    const n = new Set(kb.chunks.length ? allSkills.map((s) => s.name) : []).size;
    return { text: `The résumé lists **${n} skills** across ${new Set(allSkills.map((s) => s.group)).size} areas. Ask "what are his skills?" for the full list.`, sources: ["Skills"] };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* One question                                                        */
/* ------------------------------------------------------------------ */

function answerOne(q: string, history: ChatMessage[], kb: Kb): Reply {
  const n = q.split(/\s+/).filter(Boolean).length;

  if (GREETING.test(q) && n <= 4) {
    return {
      text: "Hi! I can tell you about Tejas's experience, his AI and backend projects, his skills, or how to reach him. What would you like to know?",
      sources: [],
    };
  }
  if (THANKS.test(q) && n <= 4) {
    return { text: `Glad to help. If you'd like to talk to Tejas directly, he's at **${site.email}**.`, sources: [] };
  }
  if (BYE.test(q) && n <= 4) {
    return { text: `Thanks for stopping by. Tejas is at **${site.email}** whenever you're ready to talk.`, sources: [] };
  }

  // A named project or company, or a pronoun pointing at the last one.
  const named = findEntity(q, kb);
  const contextual =
    !named && (PRONOUN.test(q) || (n <= 5 && (ASK_WHEN.test(q) || ASK_STACK.test(q) || ASK_LINK.test(q)))) ? lastEntity(history, kb) : null;
  const entity = named ?? contextual;
  // "Did he use Kafka at Agix?" is a skill question; "what stack at Agix?" is about the role.
  const isSkillQ = SKILL_Q.test(q) && findSkills(q).length > 0;
  if (entity && !isSkillQ && !FOLLOW_UP.test(q)) return entityAnswer(entity, q, kb);

  // "Tell me more" continues the last project/role, with the fuller facts.
  if (FOLLOW_UP.test(q) && n <= 5) {
    const prev = lastEntity(history, kb);
    if (prev) {
      const id = prev.kind === "project" ? `project-${prev.project.slug}` : `exp-${prev.job.id}`;
      const chunk = kb.chunks.find((c) => c.id === id);
      if (chunk) return { text: chunk.text, sources: [label(chunk)] };
    }
  }

  const count = countAnswer(q, kb);
  if (count) return count;

  const skill = skillAnswer(q, kb);
  if (skill) return skill;

  // "Who is he?", "Tell me about him": nothing left after stopwords.
  if (!tokenize(q).length && /\b(he|him|his|tejas|tarle|who|yourself)\b/i.test(q)) {
    const profile = kb.chunks.find((c) => c.id === "profile")!;
    return { text: profile.answer ?? profile.text, sources: [profile.title] };
  }

  // Retrieval. Vague follow-ups lean on the previous question.
  const prevUser = history.filter((m) => m.role === "user").at(-1)?.content ?? "";
  let hits: Hit[] = search(kb.index, q, 3);
  if ((FOLLOW_UP.test(q) || !hits.length || hits[0].score < MIN_SCORE) && prevUser) {
    const withContext = search(kb.index, `${q} ${prevUser}`, 3);
    if (withContext[0] && (!hits[0] || withContext[0].score > hits[0].score)) hits = withContext;
  }
  const top = hits[0];

  if (!top || top.score < MIN_SCORE) {
    const near = (hits.length ? hits : search(kb.index, q, 2)).filter((h) => h.score > 0.8).map((h) => h.chunk.title.toLowerCase());
    return {
      text:
        `I can only answer questions about Tejas and his work: his experience, AI and backend projects, skills, education, and how to reach him.` +
        (near.length ? ` Did you mean his ${near.slice(0, 2).join(" or ")}?` : ` For anything else, email him at **${site.email}**.`),
      sources: [],
    };
  }

  // Follow-up "tell me more" on the same topic gets the fuller facts.
  if (FOLLOW_UP.test(q) && top.chunk.answer && top.chunk.text.length > top.chunk.answer.length) {
    return { text: top.chunk.text, sources: [label(top.chunk)] };
  }
  return { text: top.chunk.answer ?? top.chunk.text, sources: [label(top.chunk)] };
}

/* ------------------------------------------------------------------ */
/* A whole message                                                     */
/* ------------------------------------------------------------------ */

/** Splits "his stack? and where did he study" into separate questions. */
function split(message: string): string[] {
  const parts = message
    .split(/\?+|\s+(?:and also|also|and|plus)\s+(?=(?:what|how|does|is|has|did|where|when|which|who|his|can|tell)\b)/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 1);
  return parts.length ? parts.slice(0, 3) : [message];
}

export function answer(messages: ChatMessage[], kb: Kb): Reply {
  const last = messages.filter((m) => m.role === "user").at(-1)?.content.trim() ?? "";
  const history = messages.slice(0, -1);
  const parts = split(last);

  const replies: Reply[] = [];
  const running = [...history];
  for (const part of parts) {
    const r = answerOne(part, running, kb);
    if (!replies.some((x) => x.text === r.text)) replies.push(r);
    running.push({ role: "user", content: part });
  }

  // Drop the "I can only answer…" filler when another part was answered.
  const useful = replies.filter((r) => r.sources.length || replies.length === 1);
  const final = useful.length ? useful : replies.slice(0, 1);
  return {
    text: final.map((r) => r.text).join("\n\n"),
    sources: [...new Set(final.flatMap((r) => r.sources))],
  };
}

/** Top chunks for a message (used for source labels and debugging). */
export function retrieve(kb: Kb, query: string, k = 3) {
  return search(kb.index, query, k);
}

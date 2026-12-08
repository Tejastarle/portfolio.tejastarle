# Tejas Tarle — Portfolio

Personal site for **Tejas Tarle, Backend Developer** (Java, Spring Boot, Node.js, AI agents and RAG).
Next.js 16, Tailwind CSS v4, Three.js, Framer Motion, Supabase (optional), and a built-in RAG assistant.

---

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

No setup needed. Without Supabase, everything renders from `src/content/fallback.ts`,
and the assistant works out of the box (it needs no API keys).

---

## What's on the page

Six short sections, each about one screen on a laptop:

| Section | What it shows | 3D formation behind it |
|---|---|---|
| Hero | Name, one-line pitch, the AI assistant prompt, résumé and email, four proof numbers | Wireframe globe with a live service mesh (api-gateway → payments → kafka → ai-agent …) |
| About | Portrait, two-paragraph bio, four focus areas | Rows of records rolling as a wave |
| Work | Three featured case studies that stack as you scroll, then a compact project index | Cluster of service containers |
| Experience | Timeline that draws as you scroll; education, publication and certifications beside it | Double helix |
| Skills | Skills index, grouped by where they're used | Trefoil knot |
| Contact | Email, copy email, ask the assistant, LinkedIn / GitHub / phone / résumé | Spiral galaxy |

It is built mobile-first: on phones the globe sits above the hero text, case-study
cards become a plain list, the assistant opens as a full-screen sheet that stays
above the Android keyboard, and the WebGL scene drops to a lighter particle count
with no bloom.

---

## The AI assistant — `src/lib/assistant/`, `src/app/api/chat/route.ts`

A chatbot that answers recruiters' questions from the résumé, on the site's
**own engine**: no OpenAI/Claude/Gemini, no API keys, no per-message cost.
Open it from the hero prompt, the floating button, the menu or Contact.

```
message ─▶ split into questions ("skills? and where did he study")
        ─▶ small talk (hi, thanks, bye)
        ─▶ project / company + field   "EcoKart stack?"  "how long at Agix?"  "Apex CRM GitHub?"
        ─▶ follow-up memory            "when was that?"  "tell me more"  (last project/role)
        ─▶ counts                      "how many years / projects / companies?"
        ─▶ skill check                 "does he know Kafka?" → yes, and where it was used
        ─▶ BM25 retrieval              typo-corrected ("paymnet" → payment), synonym-expanded
        ─▶ honest fallback             only answers about Tejas; suggests close topics
```

- **Deterministic and grounded.** Every answer is built from `site.ts`, `content/*`
  or Supabase data, and shows which résumé section it came from.
- **Typo tolerant.** Damerau-Levenshtein matching on words, project names and companies.
- **Runs anywhere.** Answers come from `/api/chat`; if that can't be reached, the
  same engine runs in the browser.
- **Protected.** Same-origin check, input limits and a per-IP rate limit
  (`CHAT_RATE_LIMIT`, default 25 per 10 minutes).

| File | Purpose |
|---|---|
| `knowledge.ts` | Builds the résumé chunks and their prepared answers |
| `retrieve.ts` | Tokeniser, synonyms, typo correction and BM25 ranking |
| `engine.ts` | Intents, entities, follow-up memory, durations and counts |
| `components/assistant/*` | Hero prompt, chat panel / mobile sheet, safe markdown renderer |

To change what it says, edit the résumé content (below); the knowledge base
rebuilds from it. Answers are written in `knowledge.ts`. Starter questions are
`STARTERS` in `client.ts`. To test it: `npx tsx` any script that calls
`answer(messages, buildKb())` from `engine.ts`.

### The WebGL engine — `src/components/scene/`

- **One canvas, one draw call for the particle field.** 24k particles (11k on phones/low-power) carry all six formations as vertex attributes; the vertex shader morphs between them as you scroll.
- **Intro assembly, curl-noise turbulence, pointer repulsion, camera choreography, Unreal bloom**, with automatic quality fallback when frame time drops.
- **Performance:** three.js loads only after `load` + idle, so it never competes with LCP. Rendering pauses in hidden tabs.
- **Accessibility:** under `prefers-reduced-motion` the scene renders static frames on scroll only; it is `aria-hidden` everywhere.
- Debug: append `?fx=high` or `?fx=low` to force a quality level.

---

## Editing content

| What | Where |
|---|---|
| Name, headline, SEO description, keywords, metrics, contact, availability | `src/lib/site.ts` |
| Skills, focus areas, education, publication | `src/content/resume.ts` |
| Projects, experience, certifications (fallback) | `src/content/fallback.ts` |
| Featured case-study bullets, request flow, stat | `src/content/caseStudies.ts` |
| Common questions (llms.txt + assistant) | `src/lib/faq.ts` |
| Résumé PDF | `public/resume.pdf` |

### If the live site reads from Supabase

Supabase rows override `fallback.ts`. On a new Supabase project, open
**Supabase → SQL Editor** and run `supabase/setup.sql` once: it creates the
tables and loads the current content. On a project that already has the
tables, `supabase/refresh-content.sql` updates the content. Both are safe to re-run.

---

## SEO

Built in:

- Title, meta description (≤160 chars), keywords, canonical, Open Graph `profile`, Twitter card
- JSON-LD `@graph`: `WebSite`, `Person` (jobTitle, worksFor, alumniOf, knowsAbout, sameAs → GitHub + LinkedIn), `ProfilePage`, `ItemList` of projects
- Per-project pages with `SoftwareSourceCode` + `BreadcrumbList` and their own OG image
- `sitemap.xml` (with image), `robots.txt`, `manifest.webmanifest`, `/llms.txt` for AI assistants
- One `h1`, labelled sections, semantic `time`/`nav`/`article`, real text for every skill
- Static generation with hourly revalidation; self-hosted fonts; no layout shift

### Do these once after deploying (this is what gets you to #1 for your name)

1. **Canonical URL.** On Vercel it defaults to the production domain. If you add a custom domain, set `NEXT_PUBLIC_SITE_URL=https://yourdomain` and redeploy.
2. **Google Search Console** → add the site → choose *HTML tag* → put the token in `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` → redeploy → Verify → submit `/sitemap.xml` → *URL Inspection* → *Request indexing* on the home page.
3. **Bing Webmaster Tools** → same, with `NEXT_PUBLIC_BING_SITE_VERIFICATION` (also feeds DuckDuckGo and ChatGPT search).
4. **Link back to the site** from LinkedIn (Contact info → Website, and the Featured section), the GitHub profile *Website* field, and a GitHub profile README. These `sameAs` links are what tie the entity "Tejas Tarle" together.
5. Keep the same name, title and photo across LinkedIn, GitHub and the site.

---

## Admin panel

`/admin` (Supabase email + password) — manage projects, posts and certifications,
plus a one-click GitHub sync (`npm run sync:github`). Gated by `src/proxy.ts`,
excluded from `robots.txt`.

## Environment

Copy .env.example to .env.local. **Never commit real keys.**

## Design tokens

Obsidian `#0A0710` · ivory `#F5EFE6` text · champagne gold `#E9BE6C`, the one
interactive accent · jade `#35D6B0` for live state only (available, present,
assistant online) · wine `#C2416A` and violet `#8E3AA8` only inside the 3D scene.
Type: Bricolage Grotesque for headings (sentence case), Instrument Sans for text,
JetBrains Mono only for literal tech (stacks, request paths). Self-hosted in `src/fonts`.

Motion: one orchestrated hero load, the scroll-driven 3D scene, stacking case
studies, the timeline that draws itself, and streaming chat replies. Everything
respects `prefers-reduced-motion`.

import { getExperience, getProjects } from "@/lib/data";
import { faq } from "@/lib/faq";
import { site } from "@/lib/site";

export const revalidate = 3600;

/**
 * /llms.txt — a plain-text summary for AI assistants (ChatGPT, Claude,
 * Perplexity, Gemini) that read sites on a user's behalf. Same facts as the
 * page, without the markup.
 */
export async function GET() {
  const [projects, experience] = await Promise.all([getProjects(), getExperience()]);

  const when = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : "Present";

  const body = `# ${site.name}

> ${site.summary}

- Role: ${site.jobTitle} · currently ${experience[0]?.role ?? site.jobTitle} at ${site.employer}
- Location: ${site.location} (open to relocation)
- Email: ${site.email}
- GitHub: ${site.github}
- LinkedIn: ${site.linkedin}
- Résumé: ${site.url}/resume.pdf

## Skills

${site.knowsAbout.join(", ")}

## Experience

${experience
  .map((e) => `- ${e.role}, ${e.company} (${when(e.start_date)} – ${when(e.end_date)})`)
  .join("\n")}

## Projects

${projects
  .map((p) => `- [${p.title}](${site.url}/projects/${p.slug}): ${p.tagline}`)
  .join("\n")}

## Common questions

${faq.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

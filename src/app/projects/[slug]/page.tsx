import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, ExternalLink, Github } from "lucide-react";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import SceneCanvas from "@/components/scene/SceneCanvas";
import ChatWidget from "@/components/assistant/ChatWidget";
import { Reveal, SplitWords } from "@/components/motion";
import { getProject, getProjects } from "@/lib/data";
import { jsonLd, projectGraph } from "@/lib/seo";
import { site } from "@/lib/site";
import { caseStudies } from "@/content/caseStudies";

export const revalidate = 3600;

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: "Project not found", robots: { index: false } };

  const description = `${project.tagline} Built by ${site.name} with ${project.stack.slice(0, 4).join(", ")}.`.slice(0, 200);
  return {
    title: `${project.title} — ${project.stack[0]} project`,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title: `${project.title} · ${site.name}`,
      description: project.tagline,
      url: `${site.url}/projects/${project.slug}`,
      authors: [site.url],
    },
    twitter: { card: "summary_large_image", title: `${project.title} · ${site.name}`, description: project.tagline },
  };
}

const LABEL = { enterprise: "Platform", web: "Web", android: "Mobile", academic: "Research" } as const;

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const cs = caseStudies[project.slug];
  const all = await getProjects();
  const related = all.filter((p) => p.id !== project.id && (p.category === project.category || p.featured)).slice(0, 3);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(projectGraph(project)) }} />
      <SceneCanvas mode="ambient" />
      <Nav base="/" />

      <main id="main" className="above-scene gutter pt-32 pb-24">
        <article className="mx-auto max-w-4xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-dim">
            <Link href="/#work" className="inline-flex items-center gap-2 hover:text-gold">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Work
            </Link>
            <span className="text-line">/</span>
            <span className="text-paper/70">{project.title}</span>
          </nav>

          <p className="mt-12 text-sm text-dim">
            <span className="text-gold">{cs?.role ?? LABEL[project.category]}</span>, {project.year}
          </p>

          <h1 className="display mt-5 text-[clamp(2.75rem,9vw,5.5rem)] text-paper">
            <SplitWords text={project.title} />
          </h1>

          <Reveal delay={0.15}>
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-paper/80">{project.tagline}</p>

            <ul className="mt-8 flex flex-wrap gap-1.5" aria-label="Stack">
              {project.stack.map((s) => (
                <li key={s} className="chip">{s}</li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap gap-3">
              {project.repo_url && (
                <a href={project.repo_url} target="_blank" rel="noopener" className="btn btn-primary">
                  <Github className="h-4 w-4" aria-hidden="true" />
                  View source
                </a>
              )}
              {project.live_url && (
                <a href={project.live_url} target="_blank" rel="noopener" className="btn btn-ghost">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Live site
                </a>
              )}
            </div>
          </Reveal>

          {(cs || project.body) && (
            <div className="mt-16 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
              {project.body && (
                <Reveal className="panel rounded-2xl p-7 sm:p-9">
                  <h2 className="eyebrow">Overview</h2>
                  <div className="mt-5 space-y-4 text-base leading-relaxed text-paper/80">
                    {project.body.split("\n\n").map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                </Reveal>
              )}
              {cs && (
                <Reveal delay={0.08} className="panel rounded-2xl p-7">
                  <h2 className="eyebrow">Highlights</h2>
                  <ul className="mt-5 space-y-3">
                    {cs.points.map((pt) => (
                      <li key={pt} className="flex gap-2.5 text-sm leading-relaxed text-paper/80">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 border-t border-paper/[0.07] pt-5">
                    <div className="display text-5xl text-gold">{cs.stat.value}</div>
                    <div className="mt-1 text-sm text-dim">{cs.stat.label}</div>
                  </div>
                </Reveal>
              )}
            </div>
          )}

          {related.length > 0 && (
            <section aria-labelledby="related-title" className="mt-24">
              <h2 id="related-title" className="eyebrow mb-6">More work</h2>
              <ul className="grid gap-3 sm:grid-cols-3">
                {related.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/projects/${r.slug}`}
                      className="panel group flex h-full flex-col rounded-2xl p-5 transition-colors hover:border-gold/40"
                    >
                      <span className="flex items-center justify-between font-semibold text-paper">
                        {r.title}
                        <ArrowUpRight className="h-4 w-4 text-dim transition-colors group-hover:text-gold" aria-hidden="true" />
                      </span>
                      <span className="mt-1.5 text-xs leading-relaxed text-dim">{r.tagline}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </main>

      <Footer />
      <ChatWidget launcherAlways />
    </>
  );
}

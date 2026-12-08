import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import SectionHeading from "@/components/SectionHeading";
import CaseStudies from "@/components/CaseStudies";
import MoreProjects from "@/components/MoreProjects";
import Timeline from "@/components/Timeline";
import Credentials from "@/components/Credentials";
import Skills from "@/components/Skills";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import SceneCanvas from "@/components/scene/SceneCanvas";
import ChatWidget from "@/components/assistant/ChatWidget";
import { getCertifications, getExperience, getProjects } from "@/lib/data";
import { homeGraph, jsonLd } from "@/lib/seo";
import { caseStudies } from "@/content/caseStudies";

// Rebuild hourly so admin edits appear without a redeploy.
export const revalidate = 3600;

export default async function Home() {
  const [projects, experience, certifications] = await Promise.all([
    getProjects(),
    getExperience(),
    getCertifications(),
  ]);

  const featured = projects.filter((p) => p.featured && caseStudies[p.slug]).slice(0, 3);
  const rest = projects.filter((p) => !featured.includes(p));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(homeGraph(projects, certifications)) }} />
      <SceneCanvas mode="story" />
      <Nav />

      <main id="main">
        <Hero />
        <About />

        <section id="work" aria-labelledby="work-title" className="above-scene gutter section">
          <div className="shell">
            <SectionHeading
              id="work-title"
              title="Selected work"
              note="An AI agent, a payments platform and an order system."
            />
            <CaseStudies projects={featured} />
            <MoreProjects projects={rest} />
          </div>
        </section>

        <section id="experience" aria-labelledby="experience-title" className="above-scene gutter section">
          <div className="shell grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeading
                id="experience-title"
                title="Experience"
                note="Backend, full-stack and Android roles, from intern to team lead."
                className="!mb-0"
              />
              <div className="hidden lg:block">
                <Credentials items={certifications} />
              </div>
            </div>
            <div>
              <Timeline items={experience} />
              {/* Phones: jobs first, then education and credentials. */}
              <div className="lg:hidden">
                <Credentials items={certifications} />
              </div>
            </div>
          </div>
        </section>

        <section id="skills" aria-labelledby="skills-title" className="above-scene gutter section">
          <div className="shell">
            <SectionHeading id="skills-title" title="Skills" note="Grouped by where I use them." />
            <Skills />
          </div>
        </section>

        <Contact />
        <Footer />
      </main>

      <ChatWidget />
    </>
  );
}

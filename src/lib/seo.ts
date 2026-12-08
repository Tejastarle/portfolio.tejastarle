import { site } from "@/lib/site";
import { education } from "@/content/resume";
import type { Certification, Project } from "@/lib/types";

/**
 * Structured data (JSON-LD).
 *
 * Everything hangs off two stable @ids, the person and the website, so that
 * every page on the site describes the same entity. That consistency is what
 * lets Google attach the portfolio, GitHub and LinkedIn to one "Tejas Tarle"
 * instead of treating them as unrelated pages.
 */

export const personId = `${site.url}/#person`;
export const websiteId = `${site.url}/#website`;

const portrait = {
  "@type": "ImageObject",
  "@id": `${site.url}/#portrait`,
  url: `${site.url}/images/tejas.jpg`,
  width: 900,
  height: 1200,
  caption: "Tejas Tarle, Backend Developer",
};

export function personSchema(certifications: Certification[] = []) {
  return {
    "@type": "Person",
    "@id": personId,
    name: site.name,
    givenName: site.givenName,
    familyName: site.familyName,
    jobTitle: site.jobTitle,
    description: site.summary,
    url: site.url,
    image: portrait,
    email: `mailto:${site.email}`,
    telephone: site.phone,
    nationality: { "@type": "Country", name: "India" },
    address: {
      "@type": "PostalAddress",
      addressLocality: site.locality,
      addressRegion: site.region,
      addressCountry: site.country,
    },
    homeLocation: {
      "@type": "Place",
      name: site.location,
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: education.school,
    },
    worksFor: {
      "@type": "Organization",
      name: site.employer,
    },
    hasOccupation: {
      "@type": "Occupation",
      name: "Backend Developer",
      occupationLocation: { "@type": "Country", name: "India" },
      skills: site.knowsAbout.join(", "),
    },
    hasCredential: certifications.map((c) => ({
      "@type": "EducationalOccupationalCredential",
      name: c.name,
      credentialCategory: "certificate",
      recognizedBy: { "@type": "Organization", name: c.issuer },
    })),
    knowsAbout: [...site.knowsAbout],
    knowsLanguage: ["English", "Hindi", "Marathi"],
    sameAs: [site.github, site.linkedin],
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: site.url,
    name: site.name,
    alternateName: ["Tejas Tarle Portfolio", "Tejas Tarle, Backend Developer"],
    description: site.description,
    inLanguage: "en-IN",
    publisher: { "@id": personId },
    author: { "@id": personId },
  };
}

/** Home page: who this is, what the site is, and what's on it. */
export function homeGraph(projects: Project[], certifications: Certification[]) {
  const modified = projects
    .map((p) => p.updated_at)
    .sort()
    .at(-1);

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteSchema(),
      personSchema(certifications),
      {
        "@type": "ProfilePage",
        "@id": `${site.url}/#profile`,
        url: site.url,
        name: `${site.name} — ${site.role}`,
        description: site.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": websiteId },
        about: { "@id": personId },
        mainEntity: { "@id": personId },
        primaryImageOfPage: { "@id": `${site.url}/#portrait` },
        ...(modified ? { dateModified: new Date(modified).toISOString() } : {}),
      },
      {
        "@type": "ItemList",
        "@id": `${site.url}/#projects`,
        name: `Projects by ${site.name}`,
        numberOfItems: projects.length,
        itemListElement: projects.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.title,
          url: `${site.url}/projects/${p.slug}`,
        })),
      },
    ],
  };
}

/** Project page: the work itself plus a breadcrumb trail back to the home page. */
export function projectGraph(project: Project) {
  const url = `${site.url}/projects/${project.slug}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": project.repo_url ? "SoftwareSourceCode" : "CreativeWork",
        "@id": `${url}#project`,
        name: project.title,
        description: project.tagline,
        url,
        mainEntityOfPage: url,
        keywords: project.stack.join(", "),
        dateModified: new Date(project.updated_at).toISOString(),
        inLanguage: "en-IN",
        isPartOf: { "@id": websiteId },
        author: { "@id": personId },
        creator: { "@id": personId },
        ...(project.repo_url
          ? {
              codeRepository: project.repo_url,
              programmingLanguage: project.language ?? project.stack[0],
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "Work", item: `${site.url}/#work` },
          { "@type": "ListItem", position: 3, name: project.title, item: url },
        ],
      },
      // Minimal person + site nodes so the @id references resolve on this page too.
      { "@type": "Person", "@id": personId, name: site.name, url: site.url, sameAs: [site.github, site.linkedin] },
      { "@type": "WebSite", "@id": websiteId, name: site.name, url: site.url },
    ],
  };
}

/** Escapes `<` so content can never close the surrounding <script> tag. */
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

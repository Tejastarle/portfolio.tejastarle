import { education, publication } from "@/content/resume";
import type { Certification } from "@/lib/types";

/** Education, publication and certifications as a compact list beside the timeline. */
export default function Credentials({ items }: { items: Certification[] }) {
  return (
    <dl className="mt-10 grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
      <div className="border-t border-paper/10 pt-4">
        <dt className="eyebrow">Education</dt>
        <dd className="mt-1.5">
          <span className="block font-semibold text-paper">{education.degree}</span>
          <span className="mt-0.5 block text-sm text-dim">
            {education.school}, {education.years}
          </span>
        </dd>
      </div>
      <div className="border-t border-paper/10 pt-4">
        <dt className="eyebrow">Publication</dt>
        <dd className="mt-1.5">
          <span className="block font-semibold text-paper">{publication.title}</span>
          <span className="mt-0.5 block text-sm text-dim">
            {publication.venue}. {publication.note}
          </span>
        </dd>
      </div>
      <div className="border-t border-paper/10 pt-4">
        <dt className="eyebrow">Certifications</dt>
        {items.map((c) => (
          <dd key={c.id} className="mt-1.5">
            {c.credential_url ? (
              <a href={c.credential_url} target="_blank" rel="noopener" className="link font-semibold text-paper">
                {c.name}
              </a>
            ) : (
              <span className="font-semibold text-paper">{c.name}</span>
            )}
            <span className="block text-sm text-dim">{c.issuer}</span>
          </dd>
        ))}
      </div>
    </dl>
  );
}

import { Fragment, type ReactNode } from "react";

/**
 * Tiny, safe markdown for assistant replies: paragraphs, "- " lists,
 * **bold**, [links](url), bare URLs and emails. Builds React nodes, never
 * HTML strings, and only allows http(s), mailto, tel and same-site links.
 */

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+)/g;

function safeHref(url: string) {
  if (/^(https?:|mailto:|tel:)/i.test(url) || url.startsWith("/")) return url;
  return null;
}

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={k}>{part.slice(2, -2)}</strong>;
    const md = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (md) {
      const href = safeHref(md[2]);
      if (!href) return <Fragment key={k}>{md[1]}</Fragment>;
      const external = /^https?:/i.test(href);
      return (
        <a key={k} href={href} target={external || href.endsWith(".pdf") ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
          {md[1]}
        </a>
      );
    }
    if (/^https?:\/\//.test(part)) {
      const clean = part.replace(/[.,;:]+$/, "");
      return (
        <Fragment key={k}>
          <a href={clean} target="_blank" rel="noopener noreferrer">
            {clean.replace(/^https?:\/\/(www\.)?/, "")}
          </a>
          {part.slice(clean.length)}
        </Fragment>
      );
    }
    if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(part)) {
      const clean = part.replace(/\.+$/, "");
      return (
        <Fragment key={k}>
          <a href={`mailto:${clean}`}>{clean}</a>
          {part.slice(clean.length)}
        </Fragment>
      );
    }
    return <Fragment key={k}>{part}</Fragment>;
  });
}

export default function Markdown({ text }: { text: string }) {
  // While a reply streams in, hide a "**" whose closing pair hasn't arrived yet.
  const marks = text.split("**").length - 1;
  const clean = marks % 2 ? text.replace(/\*\*(?!.*\*\*)/s, "") : text;
  const blocks = clean.trim().split(/\n{2,}/);
  return (
    <div className="chat-md">
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l));
        if (isList) {
          return (
            <ul key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""), `${bi}-${li}`)}</li>
              ))}
            </ul>
          );
        }
        // Mixed block: a lead line followed by list items.
        const firstItem = lines.findIndex((l) => /^\s*([-*•]|\d+\.)\s+/.test(l));
        if (firstItem > 0 && lines.slice(firstItem).every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l))) {
          return (
            <Fragment key={bi}>
              <p>{inline(lines.slice(0, firstItem).join(" "), `${bi}-p`)}</p>
              <ul>
                {lines.slice(firstItem).map((l, li) => (
                  <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""), `${bi}-${li}`)}</li>
                ))}
              </ul>
            </Fragment>
          );
        }
        return <p key={bi}>{inline(lines.join(" "), `${bi}`)}</p>;
      })}
    </div>
  );
}

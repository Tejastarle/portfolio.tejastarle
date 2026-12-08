import { ArrowUp } from "lucide-react";
import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="above-scene gutter border-t border-paper/[0.07] py-8 pb-24 sm:pb-8">
      <div className="shell flex flex-col gap-4 text-sm text-dim sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {new Date().getFullYear()} {site.name}, Nashik, India
        </span>
        <nav aria-label="Footer" className="flex items-center gap-6">
          <a href={site.github} target="_blank" rel="noopener me" className="link">GitHub</a>
          <a href={site.linkedin} target="_blank" rel="noopener me" className="link">LinkedIn</a>
          <a href="/#top" className="link inline-flex items-center gap-1.5">
            Back to top <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </footer>
  );
}

import { Reveal, SplitWords } from "./motion";

type Props = {
  id: string;
  title: string;
  note?: string;
  className?: string;
};

/** Section h2 and a one-line note. The h2 id labels its section. */
export default function SectionHeading({ id, title, note, className = "" }: Props) {
  return (
    <header className={`mb-10 lg:mb-14 ${className}`}>
      <h2 id={id} className="display max-w-3xl text-[clamp(2.1rem,5vw,3.5rem)] text-paper">
        <SplitWords text={title} />
      </h2>
      {note && (
        <Reveal delay={0.1} y={12}>
          <p className="measure mt-4 text-base leading-relaxed text-dim sm:text-lg">{note}</p>
        </Reveal>
      )}
    </header>
  );
}

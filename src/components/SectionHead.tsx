import Reveal from "./Reveal";

interface SectionHeadProps {
  index: string;
  title: string;
  lead?: string;
}

export default function SectionHead({ index, title, lead }: SectionHeadProps) {
  return (
    <Reveal className="mb-10 sm:mb-14">
      <div className="flex items-baseline gap-4">
        <span className="font-mono text-sm text-brass-400 tabular-nums shrink-0">/{index}</span>
        <div className="h-px flex-1 bg-gradient-to-r from-ink-600 to-transparent translate-y-[-4px]" />
      </div>
      <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.08] tracking-tight max-w-3xl">
        {title}
      </h2>
      {lead && <p className="mt-4 max-w-2xl text-mist-300 text-base sm:text-lg leading-relaxed">{lead}</p>}
    </Reveal>
  );
}

import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import { FAQ_ITEMS } from "../lib/sources";

export default function Faq() {
  return (
    <section className="scroll-mt-24">
      <SectionHead index="07" title="Вопросы, которые задают первым делом" />
      <div className="max-w-3xl divide-y divide-ink-700 border-y border-ink-700">
        {FAQ_ITEMS.map((item, i) => (
          <Reveal key={item.q} delay={i * 60}>
            <details className="group">
              <summary className="flex items-center gap-4 py-5 cursor-pointer list-none select-none hover:text-brass-300 transition-colors">
                <span className="font-mono text-[12px] text-mist-500 tabular-nums shrink-0">0{i + 1}</span>
                <span className="font-display text-[15px] sm:text-base font-semibold text-mist-100 group-hover:text-brass-300 transition-colors flex-1">
                  {item.q}
                </span>
                <svg
                  className="shrink-0 text-mist-400 transition-transform duration-300 group-open:rotate-45"
                  width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
                >
                  <path d="M8 3v10M3 8h10" />
                </svg>
              </summary>
              <p className="pb-6 pl-9 pr-8 text-mist-300 leading-relaxed text-[15px] -mt-1">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

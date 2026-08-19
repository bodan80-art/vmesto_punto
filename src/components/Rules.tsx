import Reveal from "./Reveal";
import SectionHead from "./SectionHead";

const RULES: Array<{ title: string; text: string; from: string; to: string }> = [
  {
    title: "Регистр сохраняется",
    text: "Каждая буква обрабатывается с учётом регистра: заглавные остаются заглавными в любой раскладке.",
    from: "Ghbdtn",
    to: "Привет",
  },
  {
    title: "Ё живёт на клавише `",
    text: "Самая левая верхняя клавиша — единственная буква, у которой нет «зеркального» символа, поэтому она отображается как есть.",
    from: "ещё",
    to: "to`",
  },
  {
    title: "Символьные клавиши — по физической позиции",
    text: "Х, Ъ, Ю, Б попадают в [ ] . , ровно туда, где эти клавиши находятся физически, — так же думает и macOS.",
    from: "хъ ю. б,",
    to: "[] ., <>",
  },
  {
    title: "Смешанное слово решает большинство",
    text: "Если в слове намешаны обе раскладки, направление определяет преобладание букв: «привeт» уедет в латиницу целиком.",
    from: "привeт",
    to: "ghbdtn",
  },
  {
    title: "Нечего менять — тишина",
    text: "Цифры, пробелы и символы без пары проходят насквозь. Если слово не изменилось, утилита просто снимает выделение и молчит.",
    from: "2026",
    to: "2026",
  },
  {
    title: "Курсор остаётся где был",
    text: "После ⌘V каретка стоит сразу за перевёрнутым словом — можно продолжать печатать, не трогая мышь.",
    from: "ghbdtn|",
    to: "привет|",
  },
];

export default function Rules() {
  return (
    <section className="scroll-mt-24">
      <SectionHead
        index="03"
        title="Правила и граничные случаи"
        lead="Поведение один в один повторяется и в браузерной песочнице, и в нативной версии — таблица букв общая."
      />
      <div className="grid sm:grid-cols-2 gap-x-10 gap-y-2">
        {RULES.map((rule, i) => (
          <Reveal key={rule.title} delay={(i % 2) * 80}>
            <div className="group flex items-start gap-4 rounded-lg px-3 py-4 -mx-3 hover:bg-ink-850/70 transition-colors border-b border-ink-800">
              <svg
                className="mt-1 shrink-0 text-jade-500 group-hover:text-jade-300 transition-colors"
                width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
              >
                <path d="m3.5 9.5 3.5 3.5 7.5-8" />
              </svg>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="font-display text-[15px] font-semibold text-mist-100">{rule.title}</h3>
                  <span className="font-mono text-[11px] text-mist-400 bg-ink-800 border border-ink-700 rounded px-2 py-0.5">
                    <span className="text-brass-300">{rule.from}</span>
                    <span className="mx-1.5 text-mist-500">→</span>
                    <span className="text-jade-300">{rule.to}</span>
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-mist-300 leading-relaxed">{rule.text}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

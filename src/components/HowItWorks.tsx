import Reveal from "./Reveal";
import SectionHead from "./SectionHead";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const ICONS = {
  ghost: (
    <svg width="26" height="26" viewBox="0 0 24 24" {...stroke}>
      <path d="M4.5 20.5V10a7.5 7.5 0 0 1 15 0v10.5l-2.5-1.9-2.5 1.9-2.5-1.9-2.5 1.9-2.5-1.9-2.5 1.9Z" />
      <circle cx="9.5" cy="10" r="0.4" fill="currentColor" />
      <circle cx="14.5" cy="10" r="0.4" fill="currentColor" />
    </svg>
  ),
  bolt: (
    <svg width="26" height="26" viewBox="0 0 24 24" {...stroke}>
      <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z" />
    </svg>
  ),
  select: (
    <svg width="26" height="26" viewBox="0 0 24 24" {...stroke}>
      <path d="M8 4.5H5.5v15H8M16 4.5h2.5v15H16" />
      <path d="M12 7.5v9" />
      <path d="M10.2 9.3 12 7.5l1.8 1.8M10.2 14.7 12 16.5l1.8-1.8" opacity="0.6" />
    </svg>
  ),
  swap: (
    <svg width="26" height="26" viewBox="0 0 24 24" {...stroke}>
      <path d="M4 8h14M14.5 4.5 18 8l-3.5 3.5" />
      <path d="M20 16H6M9.5 12.5 6 16l3.5 3.5" opacity="0.6" />
    </svg>
  ),
  clipboard: (
    <svg width="26" height="26" viewBox="0 0 24 24" {...stroke}>
      <rect x="5.5" y="4.5" width="13" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="m9 14 2.2 2.2L15.5 12" />
    </svg>
  ),
  globe: (
    <svg width="26" height="26" viewBox="0 0 24 24" {...stroke}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.6 2.3 4 5.2 4 8.5s-1.4 6.2-4 8.5c-2.6-2.3-4-5.2-4-8.5s1.4-6.2 4-8.5Z" />
    </svg>
  ),
};

const STEPS: Array<{ icon: keyof typeof ICONS; title: string; text: string; code: string }> = [
  {
    icon: "ghost",
    title: "Резидент-невидимка",
    text: "Приложение стартует с политикой .accessory и флагом LSUIElement: ни окна, ни иконки в Dock, ни пункта в ⌘Tab. Единственный след — символ ⇄ в строке меню, да и тот можно спрятать.",
    code: "app.setActivationPolicy(.accessory)",
  },
  {
    icon: "bolt",
    title: "Ловим ⌘⌥ в любом приложении",
    text: "Глобальный монитор NSEvent слушает flagsChanged и срабатывает ровно в тот момент, когда зажаты только Command и Option — в любом приложении, даже полноэкранном.",
    code: "addGlobalMonitorForEvents(.flagsChanged)",
  },
  {
    icon: "select",
    title: "Выделяем последнее слово",
    text: "Утилита синтезирует нажатие ⇧⌥← через CGEvent — macOS сама аккуратно выделяет слово перед курсором, где бы вы ни печатали: в браузере, редакторе или мессенджере.",
    code: "CGEvent(virtualKey: 123, flags: ⇧⌥)",
  },
  {
    icon: "swap",
    title: "Конвертируем по таблице 33 пар",
    text: "Выделенное слово уезжает в буфер (⌘C), каждая буква проходит через таблицу ЙЦУКЕН ↔ QWERTY с сохранением регистра. Кириллица — в латиницу, латиница — в кириллицу.",
    code: "Layout.flip(word) // 33 пары букв",
  },
  {
    icon: "clipboard",
    title: "Вставляем и заметаем следы",
    text: "⌘V заменяет выделенное слово на конвертированное. Затем утилита возвращает в буфер обмена то, что вы копировали до неё, — ваш клипборд остаётся нетронутым.",
    code: "pasteboard.setString(savedString)",
  },
  {
    icon: "globe",
    title: "Переключаем раскладку ввода",
    text: "После конвертации утилита активирует раскладку, в которую был переворот: после EN→RU — Русскую, после RU→EN — English (ABC/US). То же, что нажать ⌃Space, только автоматически: дальнейший набор идёт уже в новой раскладке. Выключается одной галочкой в настройках.",
    code: "TISSelectInputSource(targetSource)",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24">
      <SectionHead
        index="02"
        title="Шесть шагов за 250 миллисекунд"
        lead="Никакой магии — только штатные механизмы системы: строка меню, глобальные события клавиатуры, синтез нажатий, таблица соответствия клавиш и системный выбор источника ввода. Ниже — механика macOS-версии; Windows-версия повторяет те же шесть шагов средствами AutoHotkey v2: SendInput, LoadKeyboardLayout, реестр автозагрузки."
      />
      <ol className="relative space-y-4 sm:space-y-5">
        <span className="absolute left-[27px] sm:left-[31px] top-4 bottom-6 w-px border-l border-dashed border-ink-600" aria-hidden="true" />
        {STEPS.map((step, i) => (
          <Reveal key={step.title} delay={i * 90} as="li">
            <div className="group relative flex gap-5 sm:gap-7 rounded-xl border border-transparent hover:border-ink-600 hover:bg-ink-850/60 transition-all duration-300 hover:translate-x-1.5 py-4 pr-4">
              <div className="relative z-10 flex flex-col items-center gap-2 shrink-0">
                <span className="flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-ink-900 border border-ink-600 text-brass-400 group-hover:text-brass-300 group-hover:border-brass-500/50 group-hover:shadow-[0_0_24px_rgba(255,180,84,0.18)] transition-all duration-300">
                  {ICONS[step.icon]}
                </span>
              </div>
              <div className="min-w-0 pt-1">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-display text-sm font-bold text-mist-500 tabular-nums">0{i + 1}</span>
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-mist-100">{step.title}</h3>
                </div>
                <p className="mt-2 text-mist-300 leading-relaxed max-w-2xl">{step.text}</p>
                <code className="mt-3 inline-block font-mono text-[12px] text-jade-300 bg-ink-800 border border-ink-700 rounded-md px-2.5 py-1.5 overflow-x-auto max-w-full">
                  {step.code}
                </code>
              </div>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

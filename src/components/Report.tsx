import type { ReactNode } from "react";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Verdict({ ok, warn }: { ok?: string; warn?: string }) {
  if (warn) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-brass-300 border border-brass-500/40 bg-brass-500/10 rounded px-2 py-0.5">
        <span className="w-1.5 h-1.5 rounded-full bg-brass-400" />
        {warn}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-jade-300 border border-jade-500/40 bg-jade-500/10 rounded px-2 py-0.5">
      <svg width="10" height="10" viewBox="0 0 12 12" {...stroke}><path d="m2.5 6.5 2.5 2.5L9.5 4" /></svg>
      {ok}
    </span>
  );
}

const AUDIT: Array<{ target: string; detail: string; verdict: ReactNode }> = [
  {
    target: "Runtime сайта",
    detail: "react 18.2.0 + react-dom — единственное, что попадает в бандл. Сетевых запросов нет, cookies нет, только localStorage для двух тумблеров демо. Известных advisory: 0.",
    verdict: <Verdict ok="0 уязвимостей" />,
  },
  {
    target: "Сборочные зависимости",
    detail: "vite 6.3.5, tailwindcss 4.1.7, typescript 5.7 — dev-only, в dist не попадают. Для vite актуально CVE-2025-58752 (закрыто в 6.3.6): затрагивает только локальный dev-сервер, не собранный сайт.",
    verdict: <Verdict warn="1 advisory · dev-only" />,
  },
  {
    target: "Нативное приложение (macOS)",
    detail: "Сторонних зависимостей нет вообще — только AppKit, Carbon.HIToolbox и ServiceManagement. Сетевой активности ноль. Единственное разрешение — «Универсальный доступ»; буфер обмена восстанавливается после каждой конвертации.",
    verdict: <Verdict ok="0 зависимостей" />,
  },
  {
    target: "Версия для Windows 11",
    detail: "Единственная зависимость — интерпретатор AutoHotkey v2 (GPL, открытый код), ставится через winget. Скрипт не делает сетевых запросов; автозагрузка — стандартный ключ HKCU\\Run. Для работы в elevated-окнах рекомендуется компиляция Ahk2Exe с манифестом UIAccess.",
    verdict: <Verdict warn="1 зависимость · open source" />,
  },
];

const TESTS: Array<{ name: string; detail: string }> = [
  {
    name: "Юнит-тесты ядра — Tests.swift",
    detail: "44 проверки: 11 базовых (регистры, «ё», цифры, знаки, пустая строка) + 33 теста симметрии — двойная конвертация обязана возвращать исходное слово для каждой пары раскладки. Запускаются в build.sh до компиляции: swiftc -o run_tests Tests.swift Layout.swift && ./run_tests, ненулевой exit code ломает сборку.",
  },
  {
    name: "UI-проверки",
    detail: "Глобальный хоткей по определению нельзя прогнать XCUITest изнутри приложения, поэтому UI-слой проверяется матрицей окружений: Заметки, Slack, Chrome, VS Code, iTerm2 — плюс защищённые поля паролей, где синтез клавиш обязан молча не сработать. Смоук-тест автоматизируется AppleScript-сценарием поверх Заметок.",
  },
  {
    name: "Демо-стенд (эта страница)",
    detail: "Песочница повторяет поведение нативного перехвата посимвольно: та же таблица 33 пар, то же правило направления «по составу букв», тот же «квик-квик». Регрессии таблицы ловит и веб-превью, и Tests.swift.",
  },
];

function Bar({ label, value, max, display, color }: { label: string; value: number; max: number; display: string; color: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] text-mist-300">{label}</span>
        <span className="font-mono text-[11px] text-mist-400">{display}</span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-ink-800 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
      </div>
    </div>
  );
}

export default function Report() {
  return (
    <section id="report" className="scroll-mt-24">
      <SectionHead
        index="06"
        title="Проверки: безопасность, тесты, токены"
        lead="Прозрачный отчёт о том, что прогнано, что взвешено и на каком железе всё это считалось. Цифры по токенам — инженерная оценка порядка величин по объёму сессии, не телеметрия."
      />

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Безопасность */}
        <Reveal>
          <div className="h-full rounded-xl border border-ink-600 bg-ink-850 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="text-jade-400">
                <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}><path d="M12 3 5 5.5v5.2c0 4.6 3 7.8 7 9.8 4-2 7-5.2 7-9.8V5.5L12 3Z" /><path d="m9 11.5 2.2 2.2L15.5 9.5" /></svg>
              </span>
              <h3 className="font-display text-lg font-semibold">Аудит безопасности</h3>
            </div>
            <ul className="mt-5 space-y-4">
              {AUDIT.map((row) => (
                <li key={row.target} className="rounded-lg border border-ink-700 bg-ink-900/60 p-4 hover:border-ink-600 transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[12px] text-mist-200">{row.target}</span>
                    {row.verdict}
                  </div>
                  <p className="mt-2 text-[13px] text-mist-400 leading-relaxed">{row.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* Тесты */}
        <Reveal delay={100}>
          <div className="h-full rounded-xl border border-ink-600 bg-ink-850 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="text-brass-400">
                <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}><path d="M9.5 3.5v5.2L4.6 17a3 3 0 0 0 2.6 4.5h9.6A3 3 0 0 0 19.4 17L14.5 8.7V3.5" /><path d="M7.5 3.5h9" /><path d="M7 14.5h10" opacity="0.55" /><circle cx="10.5" cy="17.5" r="0.4" fill="currentColor" /><circle cx="13.5" cy="18.5" r="0.4" fill="currentColor" /></svg>
              </span>
              <h3 className="font-display text-lg font-semibold">Тестовый контур</h3>
            </div>
            <ul className="mt-5 space-y-4">
              {TESTS.map((t) => (
                <li key={t.name} className="rounded-lg border border-ink-700 bg-ink-900/60 p-4 hover:border-ink-600 transition-colors">
                  <p className="font-mono text-[12px] text-mist-200">{t.name}</p>
                  <p className="mt-2 text-[13px] text-mist-400 leading-relaxed">{t.detail}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-lg bg-ink-950 border border-ink-700 px-4 py-3 font-mono text-[12px] text-mist-300 flex items-center gap-2 overflow-x-auto term-scroll">
              <span className="text-jade-500">$</span>
              <span className="whitespace-nowrap">swiftc -o run_tests Tests.swift Layout.swift && ./run_tests</span>
              <span className="ml-auto shrink-0 text-jade-300">44 ✓</span>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Токены и железо */}
      <Reveal delay={140}>
        <div className="mt-5 rounded-xl border border-ink-600 bg-ink-850 overflow-hidden">
          <div className="flex items-center gap-3 px-5 sm:px-6 pt-5">
            <span className="text-mist-300">
              <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" rx="1" /><path d="M9 2.5v1.5M15 2.5v1.5M9 20v1.5M15 20v1.5M2.5 9H4M2.5 15H4M20 9h1.5M20 15h1.5" /></svg>
            </span>
            <h3 className="font-display text-lg font-semibold">Токены, кэш и железо: сколько это стоило в вычислениях</h3>
          </div>

          <div className="grid md:grid-cols-3 gap-4 p-5 sm:p-6">
            <div className="rounded-lg border border-ink-700 bg-ink-900/60 p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-mist-500">Сессия (оценка)</p>
              <dl className="mt-3 space-y-2 font-mono text-[12.5px]">
                <div className="flex justify-between gap-2"><dt className="text-mist-400">шагов / файлов</dt><dd className="text-mist-100">≈ 45 / 15</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-mist-400">вход + кэш-контекст</dt><dd className="text-brass-300">≈ 250–350k токенов</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-mist-400">сгенерировано</dt><dd className="text-jade-300">≈ 70–90k токенов</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-mist-400">доля кэш-попаданий</dt><dd className="text-mist-100">≈ 60–70 %</dd></div>
              </dl>
              <p className="mt-3 text-[12px] text-mist-500 leading-relaxed">
                Промпт-кэш — главный множитель: каждый шаг перечитывает растущий контекст, и кэширование префикса удешевляет повторное вычисление примерно на порядок.
              </p>
            </div>

            <div className="rounded-lg border border-ink-700 bg-ink-900/60 p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-mist-500">Где считалось</p>
              <dl className="mt-3 space-y-2 font-mono text-[12.5px]">
                <div className="flex justify-between gap-2"><dt className="text-mist-400">инференс</dt><dd className="text-mist-100">дата-центр, H100/H200-класс</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-mist-400">вес модели</dt><dd className="text-mist-100">сотни ГБ (INT4)</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-mist-400">задержка ответа</dt><dd className="text-mist-100">секунды на шаг</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-mist-400">обучение такого класса</dt><dd className="text-mist-100">тысячи GPU-лет</dd></div>
              </dl>
              <p className="mt-3 text-[12px] text-mist-500 leading-relaxed">
                Frontier-модель физически не помещается в потребительскую карту ни в одном квантовании — только инференс-кластер.
              </p>
            </div>

            <div className="rounded-lg border border-ink-700 bg-ink-900/60 p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-mist-500">Локально: RTX 5060 · 16 ГБ</p>
              <div className="mt-3 space-y-3">
                <Bar label="скорость, локальная 8B-Q4" value={60} max={90} display="≈ 50–70 ток/с" color="bg-jade-500" />
                <Bar label="память под frontier (INT4)" value={400} max={400} display="≈ 400+ ГБ ≫ 16 ГБ" color="bg-ember-400" />
                <Bar label="память под 8B-Q4" value={5} max={400} display="≈ 5 ГБ — влезает" color="bg-brass-400" />
              </div>
              <p className="mt-3 text-[12px] text-mist-500 leading-relaxed">
                5060 (448 ГБ/с GDDR7) быстро крутит открытые 7–14B, но эквивалент этой модели на ней не запустить: нужно ~8×H100-80 даже для инференса. Повторить задачу локальной 8B — реалистично за вечер, 3–6 часов итераций, с заметно более скромным результатом.
              </p>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-5">
            <div className="rounded-lg border border-ink-700 bg-ink-950 px-4 py-3 font-mono text-[12px] text-mist-400 leading-relaxed">
              <span className="text-brass-300">итог:</span> сама утилита LayoutFlip — десятки КБ Swift без единой зависимости; «тяжёлой» была только разработка.
              Эквивалентные вычисления на одной RTX 5060 невозможны по памяти, на кластере из 8×H100 инференс такой сессии занял бы те же минуты,
              а локальная открытая модель справилась бы с задачей за вечер — проще, но без настроек, тестов и отчёта.
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

import { useState } from "react";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import { INSTALL_COMMANDS, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE } from "../lib/sources";

function download(name: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

function CopyChip({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          /* clipboard недоступен — молча */
        }
        setOk(true);
        setTimeout(() => setOk(false), 1400);
      }}
      className={`shrink-0 font-mono text-[11px] px-2.5 py-1 rounded-md border transition-all ${
        ok ? "border-jade-500/70 text-jade-300" : "border-ink-600 text-mist-400 hover:text-mist-100 hover:border-ink-600/0 hover:bg-ink-700"
      }`}
      title="Скопировать команду"
    >
      {ok ? "✓ скопировано" : "копировать"}
    </button>
  );
}

const FILES_TO_SAVE: Array<{ name: string; content: string }> = [
  { name: "main.swift", content: SWIFT_SOURCE },
  { name: "Info.plist", content: PLIST_SOURCE },
  { name: "build.sh", content: BUILD_SOURCE },
];

export default function Install() {
  return (
    <section id="install" className="scroll-mt-24">
      <SectionHead
        index="05"
        title="Установка за четыре минуты"
        lead="Понадобится только Терминал и Command Line Tools. Никакого Xcode, никаких подписок разработчика — обычная ad-hoc сборка на вашем Mac."
      />

      <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10">
        {/* левая колонка: файлы */}
        <div className="lg:sticky lg:top-24 self-start">
          <Reveal>
            <p className="text-mist-300 leading-relaxed">
              Сохраните три файла из раздела <a href="#code" className="text-brass-300 underline decoration-brass-500/40 underline-offset-4 hover:decoration-brass-300 transition-colors">«Исходник»</a> в одну папку. Затем выполните команды справа — скрипт скомпилирует Swift, соберёт пакет <span className="font-mono text-[13px] text-jade-300">LayoutFlip.app</span> и подпишет его ad-hoc подписью.
            </p>
            <div className="mt-6 space-y-2.5">
              {FILES_TO_SAVE.map((f) => (
                <div key={f.name} className="flex items-center gap-3 rounded-lg border border-ink-600 bg-ink-850 px-4 py-3 hover:border-ink-600/60 hover:bg-ink-800 transition-colors">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-brass-400 shrink-0">
                    <path d="M10.5 2.5H5a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 5 15.5h8a1.5 1.5 0 0 0 1.5-1.5V6.5l-4-4Z" />
                    <path d="M10.5 2.5v4h4" />
                  </svg>
                  <span className="font-mono text-sm text-mist-100">{f.name}</span>
                  <button
                    onClick={() => download(f.name, f.content)}
                    className="ml-auto inline-flex items-center gap-1.5 font-mono text-[11px] text-mist-400 hover:text-jade-300 transition-colors"
                  >
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
                    скачать
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-lg border border-brass-500/25 bg-brass-500/5 px-4 py-3.5">
              <p className="text-sm text-mist-300 leading-relaxed">
                <span className="text-brass-300 font-semibold">Автозагрузка</span> вшита в код: при первом запуске утилита регистрирует себя через <span className="font-mono text-[12px] text-jade-300">SMAppService</span> и стартует при каждом входе в систему. Отключается в Настройках → Основные → Объекты входа.
              </p>
            </div>
          </Reveal>
        </div>

        {/* правая колонка: шаги */}
        <div className="space-y-4">
          {INSTALL_COMMANDS.map((step, i) => (
            <Reveal key={step.cmd} delay={i * 70}>
              <div className="group rounded-xl border border-ink-600 bg-ink-850 overflow-hidden hover:border-ink-600/70 transition-colors">
                <div className="flex items-center gap-3 px-4 pt-3.5">
                  <span className="flex items-center justify-center w-7 h-7 rounded-full border border-brass-500/40 bg-brass-500/10 font-display text-[12px] font-bold text-brass-300">
                    {i + 1}
                  </span>
                  <span className="text-sm text-mist-300">{step.note}</span>
                </div>
                <div className="flex items-center gap-3 m-3 px-4 py-3 rounded-lg bg-ink-950 border border-ink-700">
                  <span className="text-jade-500 font-mono text-sm select-none">$</span>
                  <code className="font-mono text-[12.5px] text-mist-100 overflow-x-auto whitespace-nowrap term-scroll">{step.cmd}</code>
                  <span className="ml-auto"><CopyChip text={step.cmd} /></span>
                </div>
              </div>
            </Reveal>
          ))}

          <Reveal delay={300}>
            <div className="rounded-xl border border-jade-500/25 bg-jade-500/5 px-5 py-4 flex items-start gap-3">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-jade-400 shrink-0 mt-0.5">
                <circle cx="10" cy="10" r="7.5" />
                <path d="m7 10.2 2.2 2.2L13 8" />
              </svg>
              <p className="text-sm text-mist-200 leading-relaxed">
                <span className="font-semibold text-jade-300">Проверка:</span> откройте Заметки, наберите <span className="font-mono text-brass-300">ghbdtn</span> и нажмите <kbd className="kbd mx-0.5">⌘</kbd><kbd className="kbd mx-0.5">⌥</kbd> — слово превратится в «привет». Значит, резидент на месте.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

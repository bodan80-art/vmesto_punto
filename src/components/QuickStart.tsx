import { useState, type ReactNode } from "react";
import Reveal from "./Reveal";
import { downloadMacApp } from "../lib/appBundle";
import { AHK_SOURCE, winInstallSource } from "../lib/sources";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex items-center justify-center w-6 h-6 shrink-0 rounded-full border border-ink-600 bg-ink-950 font-mono text-[11px] text-mist-300 mt-0.5">
        {n}
      </span>
      <span className="text-[13.5px] leading-relaxed text-mist-300">{children}</span>
    </li>
  );
}

function saveFile(name: string, content: string) {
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

export default function QuickStart() {
  const [busy, setBusy] = useState(false);

  const onMac = async () => {
    setBusy(true);
    try {
      await downloadMacApp();
    } finally {
      setTimeout(() => setBusy(false), 600);
    }
  };

  return (
    <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 -mt-4">
      <Reveal>
        <div className="flex items-center gap-3 mb-5">
          <span className="font-mono text-sm text-brass-400 tabular-nums">/00</span>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Я просто хочу программу</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-ink-600 to-transparent" />
        </div>
      </Reveal>

      <div className="grid md:grid-cols-5 gap-5">
        {/* ============ Mac — главный сценарий ============ */}
        <Reveal delay={60} className="md:col-span-3">
          <div className="group h-full rounded-xl border border-brass-500/40 bg-ink-850 p-5 sm:p-7 hover:border-brass-400/70 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(255,180,84,0.14)] transition-all duration-300">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-brass-500/10 border border-brass-500/30 text-brass-300 group-hover:scale-105 transition-transform">
                <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}>
                  <path d="M15.5 3.5c.3 2.1-1 3.6-2.7 3.8-.3-1.9 1-3.5 2.7-3.8Z" />
                  <path d="M18.9 13.2c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.9-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.6-1-2.7-3.8Z" />
                </svg>
              </span>
              <div>
                <p className="font-display text-xl font-bold text-mist-100">Один файл для Mac — как обычная программа</p>
                <p className="font-mono text-[11px] text-mist-500">скачал → перетащил в «Программы» → запустил → забыл</p>
              </div>
            </div>

            <ul className="mt-6 space-y-3.5">
              <Step n={1}>
                Нажми большую кнопку ниже — скачается архив <b className="text-mist-100">LayoutFlip.app.zip</b>.
              </Step>
              <Step n={2}>
                Кликни по архиву один раз — рядом появится файл программы <b className="text-mist-100">LayoutFlip.app</b>.
              </Step>
              <Step n={3}>
                Перетащи <b className="text-mist-100">LayoutFlip.app</b> в папку <b className="text-mist-100">«Программы»</b> (Applications).
              </Step>
              <Step n={4}>
                Запусти двойным кликом. Первый раз macOS может спросить — кликни <b className="text-mist-100">правой кнопкой → «Открыть»</b>. Готово: символ <span className="text-brass-300">⇄</span> в строке меню, хоткей <kbd className="kbd">⌘</kbd>+<kbd className="kbd">⌥</kbd>.
              </Step>
            </ul>

            <button
              onClick={onMac}
              disabled={busy}
              className="mt-6 w-full inline-flex items-center justify-center gap-2.5 rounded-lg bg-brass-400 text-ink-950 px-5 py-3.5 text-base font-bold hover:bg-brass-300 active:translate-y-px transition-all shadow-[0_8px_30px_rgba(255,180,84,0.25)] disabled:opacity-60"
            >
              <svg width="17" height="17" viewBox="0 0 16 16" {...stroke} strokeWidth={1.9}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
              {busy ? "Собираю программу…" : "Скачать LayoutFlip.app для Mac"}
            </button>

            <p className="mt-3.5 text-[12px] leading-relaxed text-mist-500">
              Первый запуск занимает ~10 секунд: программа один раз собирает себя, дальше — обычное приложение.
              Если Mac попросит «Инструменты командной строки» — нажми <b className="text-mist-300">«Установить»</b> (ставится один раз) и запусти программу ещё раз.
              Автозагрузка включится сама; ярлык появится в Launchpad.
            </p>
          </div>
        </Reveal>

        {/* ============ Windows ============ */}
        <Reveal delay={160} className="md:col-span-2">
          <div className="group h-full rounded-xl border border-jade-500/25 bg-ink-850 p-5 sm:p-6 hover:border-jade-400/60 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(94,234,212,0.1)] transition-all duration-300 flex flex-col">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-11 h-11 rounded-lg bg-jade-500/10 border border-jade-500/30 text-jade-300 group-hover:scale-105 transition-transform">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                  <path d="M3.5 5.6 10.8 4.5v6.3H3.5V5.6ZM11.8 4.3l8.7-1.3v7.8h-8.7V4.3ZM3.5 12.9h7.3v6.3l-7.3-1.1v-5.2ZM11.8 12.9h8.7v8.1l-8.7-1.3v-6.8Z" />
                </svg>
              </span>
              <div>
                <p className="font-display text-lg font-bold text-mist-100">Windows 11</p>
                <p className="font-mono text-[11px] text-mist-500">одна команда — сама всё поставит</p>
              </div>
            </div>

            <ul className="mt-5 space-y-3 flex-1">
              <Step n={1}>
                Скачай <b className="text-mist-100">install-windows.ps1</b> кнопкой ниже.
              </Step>
              <Step n={2}>
                Кликни по файлу <b className="text-mist-100">правой кнопкой → «Выполнить с помощью PowerShell»</b>. Скрипт сам поставит всё нужное и запустит программу.
              </Step>
              <Step n={3}>
                Готово: LayoutFlip в трее, хоткей <kbd className="kbd">Ctrl</kbd>+<kbd className="kbd">Alt</kbd>, стартует вместе с Windows.
              </Step>
            </ul>

            <button
              onClick={() => saveFile("install-windows.ps1", winInstallSource(AHK_SOURCE))}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-jade-500/40 text-jade-300 px-4 py-3 text-sm font-bold hover:bg-jade-500/10 hover:border-jade-400/70 active:translate-y-px transition-all"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" {...stroke} strokeWidth={1.9}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
              Скачать установщик для Windows
            </button>
          </div>
        </Reveal>
      </div>

      <Reveal delay={220}>
        <p className="mt-4 text-[12px] text-mist-500 text-center">
          Для любопытных: <a href="#code" className="text-mist-300 underline decoration-ink-600 underline-offset-4 hover:text-brass-300 transition-colors">исходники и сборка вручную</a> — ниже на странице.
        </p>
      </Reveal>
    </section>
  );
}

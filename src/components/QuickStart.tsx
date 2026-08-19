import type { ReactNode } from "react";
import Reveal from "./Reveal";
import {
  LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE, AHK_SOURCE,
  macInstallSource, winInstallSource,
} from "../lib/sources";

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

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex items-center justify-center w-6 h-6 shrink-0 rounded-full border border-ink-600 bg-ink-950 font-mono text-[11px] text-mist-300 mt-0.5">
        {n}
      </span>
      <span className="text-[13.5px] leading-relaxed text-mist-300">{children}</span>
    </li>
  );
}

export default function QuickStart() {
  return (
    <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 -mt-4">
      <Reveal>
        <div className="flex items-center gap-3 mb-5">
          <span className="font-mono text-sm text-brass-400 tabular-nums">/00</span>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Быстрый старт: скачать → запустить</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-ink-600 to-transparent" />
        </div>
      </Reveal>

      <div className="grid md:grid-cols-2 gap-5">
        {/* macOS */}
        <Reveal delay={60}>
          <div className="group h-full rounded-xl border border-brass-500/30 bg-ink-850 p-5 sm:p-6 hover:border-brass-400/60 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(255,180,84,0.12)] transition-all duration-300">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-11 h-11 rounded-lg bg-brass-500/10 border border-brass-500/30 text-brass-300 group-hover:scale-105 transition-transform">
                <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
                  <path d="M15.5 3.5c.3 2.1-1 3.6-2.7 3.8-.3-1.9 1-3.5 2.7-3.8Z" />
                  <path d="M18.9 13.2c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.9-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.6-1-2.7-3.8Z" />
                </svg>
              </span>
              <div>
                <p className="font-display text-lg font-bold text-mist-100">MacBook · macOS 13+</p>
                <p className="font-mono text-[11px] text-mist-500">Swift · ярлык в Launchpad · автозагрузка</p>
              </div>
            </div>

            <ul className="mt-5 space-y-3">
              <Step n={1}>
                Скачайте <button onClick={() => saveFile("install-macos.sh", macInstallSource(LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE))} className="font-mono text-[12.5px] text-brass-300 underline decoration-brass-500/50 underline-offset-4 hover:text-brass-400 transition-colors">install-macos.sh</button> — все исходники уже зашиты внутрь.
              </Step>
              <Step n={2}>
                Откройте Терминал и выполните одну команду:
                <span className="mt-1.5 flex items-center gap-2 font-mono text-[12px] bg-ink-950 border border-ink-700 rounded-md px-3 py-2">
                  <span className="text-jade-500">$</span>
                  <code className="text-mist-100">bash ~/Downloads/install-macos.sh</code>
                </span>
              </Step>
              <Step n={3}>
                Разрешите доступ: Настройки → Конфиденциальность и безопасность → <b className="text-mist-100">Универсальный доступ</b> → включите LayoutFlip. Готово: в строке меню появился символ <span className="text-brass-300">⇄</span>.
              </Step>
            </ul>
            <button
              onClick={() => saveFile("install-macos.sh", macInstallSource(LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE))}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brass-400 text-ink-950 px-4 py-2.5 text-sm font-bold hover:bg-brass-300 active:translate-y-px transition-all shadow-[0_6px_24px_rgba(255,180,84,0.22)]"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" {...stroke} strokeWidth={1.9}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
              Скачать install-macos.sh
            </button>
          </div>
        </Reveal>

        {/* Windows */}
        <Reveal delay={140}>
          <div className="group h-full rounded-xl border border-jade-500/25 bg-ink-850 p-5 sm:p-6 hover:border-jade-400/60 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(94,234,212,0.1)] transition-all duration-300">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-11 h-11 rounded-lg bg-jade-500/10 border border-jade-500/30 text-jade-300 group-hover:scale-105 transition-transform">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                  <path d="M3.5 5.6 10.8 4.5v6.3H3.5V5.6ZM11.8 4.3l8.7-1.3v7.8h-8.7V4.3ZM3.5 12.9h7.3v6.3l-7.3-1.1v-5.2ZM11.8 12.9h8.7v8.1l-8.7-1.3v-6.8Z" />
                </svg>
              </span>
              <div>
                <p className="font-display text-lg font-bold text-mist-100">Windows 11</p>
                <p className="font-mono text-[11px] text-mist-500">AutoHotkey v2 · трей · winget</p>
              </div>
            </div>

            <ul className="mt-5 space-y-3">
              <Step n={1}>
                Скачайте <button onClick={() => saveFile("install-windows.ps1", winInstallSource(AHK_SOURCE))} className="font-mono text-[12.5px] text-jade-300 underline decoration-jade-500/50 underline-offset-4 hover:text-jade-400 transition-colors">install-windows.ps1</button> — скрипт сам поставит AutoHotkey v2 через winget.
              </Step>
              <Step n={2}>
                Кликните по файлу <b className="text-mist-100">правой кнопкой → «Выполнить с помощью PowerShell»</b>. Если система сопротивляется, в PowerShell выполните:
                <span className="mt-1.5 flex items-center gap-2 font-mono text-[12px] bg-ink-950 border border-ink-700 rounded-md px-3 py-2">
                  <span className="text-jade-500">PS&gt;</span>
                  <code className="text-mist-100">powershell -ExecutionPolicy Bypass -File .\install-windows.ps1</code>
                </span>
              </Step>
              <Step n={3}>
                Готово: LayoutFlip живёт в трее и стартует с системой. Хоткей <kbd className="kbd">Ctrl</kbd> + <kbd className="kbd">Alt</kbd>, настройки — правый клик по значку в трее.
              </Step>
            </ul>
            <button
              onClick={() => saveFile("install-windows.ps1", winInstallSource(AHK_SOURCE))}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-jade-500/60 text-jade-300 px-4 py-2.5 text-sm font-bold hover:bg-jade-500/10 hover:text-jade-400 active:translate-y-px transition-all"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" {...stroke} strokeWidth={1.9}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
              Скачать install-windows.ps1
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import { useState } from "react";
import JSZip from "jszip";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import {
  INSTALL_COMMANDS,
  LAYOUT_SWIFT,
  SWIFT_SOURCE,
  PLIST_SOURCE,
  BUILD_SOURCE,
  TESTS_SOURCE,
  AHK_SOURCE,
  macInstallSource,
  winInstallSource,
  ROOT_README,
} from "../lib/sources";
import { MAC_FILES, WIN_FILES } from "./CodeSection";
import { downloadMacApp, fillMacAppFolder } from "../lib/appBundle";

const ICON_URL =
  "https://image.qwenlm.ai/generated-images/63822e08-31c5-471d-a88c-40f28152b40c/_result.png";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

function downloadText(name: string, content: string) {
  downloadBlob(name, new Blob([content], { type: "text/plain;charset=utf-8" }));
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
        ok
          ? "border-jade-500/70 text-jade-300"
          : "border-ink-600 text-mist-400 hover:text-mist-100 hover:bg-ink-700"
      }`}
      title="Скопировать команду"
    >
      {ok ? "✓ скопировано" : "копировать"}
    </button>
  );
}

function FileRow({ name, content }: { name: string; content: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-ink-600 bg-ink-850 px-3.5 py-2.5 hover:bg-ink-800 transition-colors">
      <svg width="16" height="16" viewBox="0 0 18 18" {...stroke} className="text-brass-400 shrink-0">
        <path d="M10.5 2.5H5a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 5 15.5h8a1.5 1.5 0 0 0 1.5-1.5V6.5l-4-4Z" />
        <path d="M10.5 2.5v4h4" />
      </svg>
      <span className="font-mono text-[12.5px] text-mist-100 truncate">{name}</span>
      <button
        onClick={() => downloadText(name, content)}
        className="ml-auto shrink-0 font-mono text-[11px] text-mist-400 hover:text-jade-300 transition-colors"
      >
        скачать
      </button>
    </div>
  );
}

const WIN_STEPS: Array<{ cmd: string; note: string }> = [
  { cmd: "winget install -e --id AutoHotkey.AutoHotkey", note: "или правый клик install-windows.ps1 → «Выполнить с помощью PowerShell» — он сам поставит всё и пропишет автозагрузку" },
  { cmd: "LayoutFlip.ahk", note: "двойной клик — утилита повиснет в трее, хоткей Ctrl+Alt уже работает" },
  { cmd: "Tray → Настройки…", note: "запись хоткея, звук, «квик-квик», смена раскладки, автозагрузка (реестр HKCU\\Run)" },
  { cmd: "Правый клик .ahk → Compile Script", note: "опционально: штатный Ahk2Exe соберёт standalone LayoutFlip.exe" },
];

export default function Install() {
  const [zipping, setZipping] = useState(false);
  const [zipped, setZipped] = useState(false);

  const buildZip = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      zip.file("README.md", ROOT_README);
      zip.file("install-macos.sh", macInstallSource(LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE));

      // готовый файл программы — можно просто перетащить в «Программы»
      await fillMacAppFolder(zip);

      const mac = zip.folder("macos");
      for (const f of MAC_FILES.slice(0, 5)) mac?.file(f.name, f.code);
      try {
        const res = await fetch(ICON_URL);
        if (res.ok) mac?.file("icon_1024.png", await res.blob());
      } catch {
        /* офлайн — зип соберётся без иконки */
      }

      const win = zip.folder("windows");
      win?.file("LayoutFlip.ahk", AHK_SOURCE);
      win?.file("install-windows.ps1", winInstallSource(AHK_SOURCE));

      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob("layoutflip-sources.zip", blob);
      setZipped(true);
      setTimeout(() => setZipped(false), 2200);
    } finally {
      setZipping(false);
    }
  };

  return (
    <section id="install" className="scroll-mt-24">
      <SectionHead
        index="05"
        title="Установка: macOS и Windows 11"
        lead="Для каждой платформы есть установщик «одной командой». Хотите всё сразу — кнопка ниже соберёт полный комплект в zip: исходники обеих версий, иконка, README."
      />

      {/* мастер-кнопка комплекта */}
      <Reveal>
        <div className="mb-10 rounded-xl border border-brass-500/30 bg-gradient-to-r from-brass-500/10 via-ink-850 to-jade-500/10 px-5 sm:px-7 py-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <div>
            <p className="font-display text-xl sm:text-2xl font-bold text-mist-100">
              layoutflip-sources.zip
            </p>
            <p className="mt-1.5 text-sm text-mist-300 max-w-xl leading-relaxed">
              Всё сразу: готовый файл программы <b className="text-mist-100">LayoutFlip.app</b> (перетащить в «Программы»), исходники macOS и Windows, иконка, установщики «одной командой» и README. Собирается прямо в браузере, без сервера.
            </p>
          </div>
          <button
            onClick={() => void buildZip()}
            disabled={zipping}
            className={`shrink-0 inline-flex items-center gap-2.5 rounded-lg px-6 py-3.5 text-[15px] font-bold transition-all active:translate-y-px ${
              zipped
                ? "bg-jade-500 text-ink-950"
                : "bg-brass-400 text-ink-950 hover:bg-brass-300 shadow-[0_10px_30px_rgba(255,180,84,0.28)]"
            } ${zipping ? "opacity-70 cursor-wait" : ""}`}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" {...stroke} strokeWidth={1.8}>
              {zipped ? <path d="m3.5 9.5 4 4L15 5.5" /> : <path d="M9 2.5v9M5.5 8 9 11.5 12.5 8M2.5 15.5h13" />}
            </svg>
            {zipping ? "Собираю…" : zipped ? "Сохранено" : "Скачать весь комплект"}
          </button>
        </div>
      </Reveal>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* ── macOS ── */}
        <Reveal>
          <div className="h-full rounded-xl border border-ink-600 bg-ink-850 overflow-hidden flex flex-col">
            <div className="flex items-center gap-3 px-5 h-14 border-b border-ink-700 bg-ink-800">
              <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" className="text-mist-200">
                <path d="M11.3 8.6c0-1.6 1.3-2.4 1.4-2.5-.8-1.1-2-1.3-2.4-1.3-1-.1-2 .6-2.5.6-.5 0-1.3-.6-2.2-.6-1.1 0-2.2.7-2.8 1.7-1.2 2.1-.3 5.2.9 6.9.6.8 1.3 1.8 2.2 1.7.9 0 1.2-.6 2.3-.6s1.4.6 2.3.6c1 0 1.6-.8 2.2-1.7.7-1 1-1.9 1-2-.1 0-2-.8-2.4-2.8ZM9.7 3.9c.5-.6.8-1.4.7-2.2-.7 0-1.5.5-2 1.1-.4.5-.8 1.3-.7 2.1.8.1 1.6-.4 2-1Z" />
              </svg>
              <h3 className="font-display text-lg font-semibold text-mist-100">macOS · Swift</h3>
              <span className="ml-auto font-mono text-[11px] text-mist-500">13+ · Apple Silicon / Intel</span>
            </div>

            <div className="p-5 space-y-3 flex-1">
              {/* рекомендуемый способ — готовый файл программы */}
              <div className="rounded-lg border border-brass-500/40 bg-brass-500/10 px-4 py-3.5">
                <p className="text-[12.5px] text-mist-100 leading-relaxed">
                  <span className="font-semibold text-brass-300">Самый простой способ:</span> скачайте готовый файл программы <span className="font-mono">LayoutFlip.app</span>, перетащите в «Программы» и запустите. Без Терминала.
                </p>
                <button
                  onClick={() => void downloadMacApp()}
                  className="mt-2.5 inline-flex items-center gap-2 rounded-md bg-brass-400 text-ink-950 px-4 py-2 text-[12.5px] font-bold hover:bg-brass-300 active:translate-y-px transition-all"
                >
                  <svg width="13" height="13" viewBox="0 0 16 16" {...stroke} strokeWidth={1.9}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
                  Скачать LayoutFlip.app
                </button>
              </div>

              <p className="text-[11px] uppercase tracking-[0.16em] text-mist-500 pt-1">или вручную через Терминал</p>

              {INSTALL_COMMANDS.slice(0, 3).map((step, i) => (
                <div key={step.cmd} className="rounded-lg border border-ink-700 bg-ink-900/60 overflow-hidden">
                  <div className="flex items-center gap-2.5 px-3.5 pt-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full border border-brass-500/40 bg-brass-500/10 font-display text-[11px] font-bold text-brass-300 shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-[12.5px] text-mist-300">{step.note}</span>
                  </div>
                  <div className="flex items-center gap-2.5 m-2.5 px-3 py-2 rounded-md bg-ink-950 border border-ink-700">
                    <span className="text-jade-500 font-mono text-[12.5px] select-none">$</span>
                    <code className="font-mono text-[12px] text-mist-100 overflow-x-auto whitespace-nowrap term-scroll">{step.cmd}</code>
                    <span className="ml-auto"><CopyChip text={step.cmd} /></span>
                  </div>
                </div>
              ))}

              <div className="rounded-lg border border-jade-500/25 bg-jade-500/5 px-4 py-3">
                <p className="text-[12.5px] text-mist-200 leading-relaxed">
                  <span className="font-semibold text-jade-300">Одной командой:</span> скачайте <span className="font-mono text-brass-300">install-macos.sh</span> и запустите <span className="font-mono text-mist-100">bash install-macos.sh</span> — тесты, сборка, установка в /Applications и запуск.
                </p>
                <button
                  onClick={() => downloadText("install-macos.sh", macInstallSource(LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE))}
                  className="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[11.5px] text-brass-300 border border-brass-500/40 rounded-md px-3 py-1.5 hover:bg-brass-500/10 transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" {...stroke}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
                  install-macos.sh
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {MAC_FILES.slice(0, 4).map((f) => (
                  <FileRow key={f.name} name={f.name} content={f.code} />
                ))}
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-ink-600 bg-ink-850 px-3.5 py-2.5">
                <img src={ICON_URL} alt="Иконка LayoutFlip" width="36" height="36" className="rounded-[9px] ring-1 ring-ink-600 shrink-0" />
                <span className="font-mono text-[12px] text-mist-100">icon_1024.png</span>
                <span className="text-[11px] text-mist-500 hidden sm:block">ярлык в Launchpad</span>
                <a
                  href={ICON_URL}
                  download="icon_1024.png"
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto font-mono text-[11px] text-mist-400 hover:text-jade-300 transition-colors"
                >
                  скачать
                </a>
              </div>

              <p className="text-[12px] text-mist-400 leading-relaxed pt-1">
                Разрешите доступ: <span className="text-mist-200">Настройки → Конфиденциальность и безопасность → Универсальный доступ</span>. Автозагрузка вшита через SMAppService.
              </p>
            </div>
          </div>
        </Reveal>

        {/* ── Windows 11 ── */}
        <Reveal delay={120}>
          <div className="h-full rounded-xl border border-ink-600 bg-ink-850 overflow-hidden flex flex-col">
            <div className="flex items-center gap-3 px-5 h-14 border-b border-ink-700 bg-ink-800">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-mist-200">
                <path d="M2 3.5 7.4 2.7v5H2V3.5Zm6.2-1 5.8-.9v6.1H8.2V2.5ZM2 9h5.4v5L2 13.2V9Zm6.2 0h5.8v6.1l-5.8-.9V9Z" />
              </svg>
              <h3 className="font-display text-lg font-semibold text-mist-100">Windows 11 · AutoHotkey v2</h3>
              <span className="ml-auto font-mono text-[11px] text-mist-500">x64 · без разрешений</span>
            </div>

            <div className="p-5 space-y-3 flex-1">
              {WIN_STEPS.map((step, i) => (
                <div key={step.cmd} className="rounded-lg border border-ink-700 bg-ink-900/60 overflow-hidden">
                  <div className="flex items-center gap-2.5 px-3.5 pt-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full border border-jade-500/40 bg-jade-500/10 font-display text-[11px] font-bold text-jade-300 shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-[12.5px] text-mist-300">{step.note}</span>
                  </div>
                  <div className="flex items-center gap-2.5 m-2.5 px-3 py-2 rounded-md bg-ink-950 border border-ink-700">
                    <span className="text-brass-400 font-mono text-[12.5px] select-none">&gt;</span>
                    <code className="font-mono text-[12px] text-mist-100 overflow-x-auto whitespace-nowrap term-scroll">{step.cmd}</code>
                    <span className="ml-auto"><CopyChip text={step.cmd} /></span>
                  </div>
                </div>
              ))}

              <div className="rounded-lg border border-jade-500/25 bg-jade-500/5 px-4 py-3">
                <p className="text-[12.5px] text-mist-200 leading-relaxed">
                  <span className="font-semibold text-jade-300">Одной командой:</span> правый клик по <span className="font-mono text-brass-300">install-windows.ps1</span> → «Выполнить с помощью PowerShell» — скрипт сам поставит AutoHotkey v2 через winget, пропишет автозагрузку и запустит утилиту в трее.
                </p>
                <button
                  onClick={() => downloadText("install-windows.ps1", winInstallSource(AHK_SOURCE))}
                  className="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[11.5px] text-jade-300 border border-jade-500/40 rounded-md px-3 py-1.5 hover:bg-jade-500/10 transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" {...stroke}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
                  install-windows.ps1
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {WIN_FILES.map((f) => (
                  <FileRow key={f.name} name={f.name} content={f.code} />
                ))}
              </div>

              <div className="rounded-lg border border-ink-600 bg-ink-900/60 px-4 py-3">
                <p className="text-[12px] text-mist-400 leading-relaxed">
                  <span className="text-mist-200 font-semibold">Паритет с macOS-версией:</span> те же 33 пары букв, регистр, «квик-квик», щелчок (SoundBeep), смена раскладки (LoadKeyboardLayout + WM_INPUTLANGCHANGEREQUEST), восстановление буфера (ClipboardAll), запись хоткея (InputHook) и настройки в LayoutFlip.ini. Единственное ограничение — UAC-окна администратора (лечится компиляцией с UIAccess).
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import {
  LAYOUT_SWIFT,
  SWIFT_SOURCE,
  PLIST_SOURCE,
  BUILD_SOURCE,
  TESTS_SOURCE,
  AHK_SOURCE,
  macInstallSource,
  winInstallSource,
} from "../lib/sources";

type Lang = "swift" | "xml" | "sh" | "ahk";

export interface FileDef {
  name: string;
  lang: Lang;
  code: string;
  hint: string;
}

export interface PlatformDef {
  id: string;
  label: string;
  tagline: string;
  files: FileDef[];
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const MAC_FILES: FileDef[] = [
  { name: "Layout.swift", lang: "swift", code: LAYOUT_SWIFT, hint: "чистое ядро — покрыто тестами" },
  { name: "main.swift", lang: "swift", code: SWIFT_SOURCE, hint: "настройки, хоткей, звук, раскладка" },
  { name: "Info.plist", lang: "xml", code: PLIST_SOURCE, hint: "иконка → ярлык в Launchpad" },
  { name: "build.sh", lang: "sh", code: BUILD_SOURCE, hint: "тесты + сборка .app из терминала" },
  { name: "Tests.swift", lang: "swift", code: TESTS_SOURCE, hint: "44 юнит-теста, без XCTest" },
  { name: "install-macos.sh", lang: "sh", code: macInstallSource(LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE), hint: "установка одной командой" },
];

export const WIN_FILES: FileDef[] = [
  { name: "LayoutFlip.ahk", lang: "ahk", code: AHK_SOURCE, hint: "вся утилита — один скрипт" },
  { name: "install-windows.ps1", lang: "sh", code: winInstallSource(AHK_SOURCE), hint: "установка одной командой + winget" },
];

const RULES: Record<Lang, { re: RegExp; classes: string[] }> = {
  swift: {
    re: /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|(@\w+)|\b(import|let|var|func|private|final|class|enum|struct|static|guard|return|if|else|in|for|while|defer|weak|self|nil|true|false|try|do|switch|case|break|continue|some|any|where|is|as)\b|\b([A-Z][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/g,
    classes: [
      "text-mist-500 italic",
      "text-brass-300",
      "text-ember-400",
      "text-jade-400",
      "text-mist-200",
      "text-jade-300/80",
    ],
  },
  xml: {
    re: /(<!--[\s\S]*?-->)|("[^"]*")|(&lt;\/?[\w:.-]+|\/?&gt;)/g,
    classes: ["text-mist-500 italic", "text-brass-300", "text-jade-400"],
  },
  sh: {
    re: /(#[^\n]*)|("[^"\n]*"|'[^'\n]*')|(\$\w+)|\b(if|then|fi|for|do|done|set|echo|mkdir|mv|cp|chmod|open|codesign|swiftc|export)\b/g,
    classes: ["text-mist-500 italic", "text-brass-300", "text-ember-400", "text-jade-400"],
  },
  ahk: {
    re: /(;[^\n]*)|("(?:[^"\n]|"")*")|(#\w+)|\b(if|else|for|in|while|return|global|static|switch|case|try|exit|true|false|not|Persistent)\b|\b(\d+(?:\.\d+)?)\b/g,
    classes: [
      "text-mist-500 italic",
      "text-brass-300",
      "text-ember-400",
      "text-jade-400",
      "text-jade-300/80",
    ],
  },
};

function highlight(code: string, lang: Lang): string {
  const escaped = code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const { re, classes } = RULES[lang];
  re.lastIndex = 0;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(escaped))) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    out += escaped.slice(last, m.index);
    const gi = m.slice(1).findIndex((g) => g !== undefined);
    out += `<span class="${classes[gi]}">${m[0]}</span>`;
    last = m.index + m[0].length;
  }
  out += escaped.slice(last);
  return out;
}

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

const AppleGlyph = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M11.3 8.6c0-1.6 1.3-2.4 1.4-2.5-.8-1.1-2-1.3-2.4-1.3-1-.1-2 .6-2.5.6-.5 0-1.3-.6-2.2-.6-1.1 0-2.2.7-2.8 1.7-1.2 2.1-.3 5.2.9 6.9.6.8 1.3 1.8 2.2 1.7.9 0 1.2-.6 2.3-.6s1.4.6 2.3.6c1 0 1.6-.8 2.2-1.7.7-1 1-1.9 1-2-.1 0-2-.8-2.4-2.8ZM9.7 3.9c.5-.6.8-1.4.7-2.2-.7 0-1.5.5-2 1.1-.4.5-.8 1.3-.7 2.1.8.1 1.6-.4 2-1Z" />
  </svg>
);

const WinGlyph = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M2 3.5 7.4 2.7v5H2V3.5Zm6.2-1 5.8-.9v6.1H8.2V2.5ZM2 9h5.4v5L2 13.2V9Zm6.2 0h5.8v6.1l-5.8-.9V9Z" />
  </svg>
);

export default function CodeSection({ platforms }: { platforms: PlatformDef[] }) {
  const [pIdx, setPIdx] = useState(0);
  const [fIdx, setFIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const platform = platforms[pIdx];
  const file = platform.files[Math.min(fIdx, platform.files.length - 1)];

  useEffect(() => {
    setFIdx(0);
  }, [pIdx]);

  const html = useMemo(() => highlight(file.code, file.lang), [file]);
  const lines = useMemo(() => html.split("\n"), [html]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file.code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = file.code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section id="code" className="scroll-mt-24">
      <SectionHead
        index="04"
        title="Исходники: macOS и Windows 11"
        lead="Обе версии делают одно и то же шестью шагами, каждая — своими штатными средствами. Скачайте файлы платформы или установщик «одной командой» (последняя вкладка каждой платформы)."
      />

      <Reveal>
        <div className="rounded-xl border border-ink-600 bg-ink-950 overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          {/* platform switch */}
          <div className="flex items-center gap-2 px-3 pt-3">
            {platforms.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setPIdx(i)}
                className={`inline-flex items-center gap-2 rounded-t-lg px-4 py-2 text-sm font-semibold transition-all border border-b-0 ${
                  i === pIdx
                    ? "bg-ink-800 border-ink-600 text-mist-100"
                    : "bg-transparent border-transparent text-mist-500 hover:text-mist-200"
                }`}
              >
                <span className={i === pIdx ? "text-brass-400" : ""}>{p.id === "mac" ? AppleGlyph : WinGlyph}</span>
                {p.label}
              </button>
            ))}
            <span className="ml-auto hidden md:block font-mono text-[11px] text-mist-500 pr-2">{platform.tagline}</span>
          </div>

          {/* file tabs */}
          <div className="flex items-center gap-1 px-3 h-12 border-y border-ink-700 bg-ink-800 overflow-x-auto">
            {platform.files.map((f, i) => (
              <button
                key={f.name}
                onClick={() => setFIdx(i)}
                className={`shrink-0 font-mono text-[12.5px] px-3.5 py-1.5 rounded-md transition-all ${
                  i === fIdx
                    ? "bg-ink-950 text-brass-300 border border-ink-600"
                    : "text-mist-400 hover:text-mist-100 border border-transparent"
                }`}
              >
                {f.name}
              </button>
            ))}
            <span className="ml-auto hidden sm:block font-mono text-[11px] text-mist-500 pr-2 shrink-0">{file.hint}</span>
          </div>

          {/* code */}
          <div className="term-scroll overflow-auto max-h-[560px]">
            <pre className="min-w-max px-0 py-4 font-mono text-[12.5px] leading-[1.7]">
              {lines.map((line, i) => (
                <div key={`${file.name}-${i}`} className="flex hover:bg-ink-850/70 px-4">
                  <span className="select-none w-10 shrink-0 text-right pr-4 text-mist-500/50 tabular-nums">{i + 1}</span>
                  <span
                    className="whitespace-pre text-mist-200"
                    dangerouslySetInnerHTML={{ __html: line.length ? line : "&nbsp;" }}
                  />
                </div>
              ))}
            </pre>
          </div>

          {/* actions */}
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-t border-ink-700 bg-ink-800">
            <button
              onClick={copy}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:translate-y-px ${
                copied
                  ? "bg-jade-500 text-ink-950"
                  : "bg-brass-400 text-ink-950 hover:bg-brass-300 shadow-[0_6px_20px_rgba(255,180,84,0.22)]"
              }`}
            >
              {copied ? (
                <>
                  <svg width="15" height="15" viewBox="0 0 16 16" {...stroke} strokeWidth={2}><path d="m3 8.5 3.5 3.5L13 4.5" /></svg>
                  Скопировано
                </>
              ) : (
                <>
                  <svg width="15" height="15" viewBox="0 0 16 16" {...stroke}><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></svg>
                  Копировать {file.name}
                </>
              )}
            </button>
            <button
              onClick={() => download(file.name, file.code)}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium border border-ink-600 text-mist-200 hover:border-jade-500/60 hover:text-jade-300 transition-all active:translate-y-px"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" {...stroke}><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
              Скачать
            </button>
            <span className="ml-auto font-mono text-[11px] text-mist-500">
              {lines.length} строк · {platform.id === "mac" ? "swift 5.9 · macOS 13+" : "ahk v2 · windows 10/11"}
            </span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

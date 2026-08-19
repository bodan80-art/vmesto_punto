import { useMemo, useState } from "react";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import { LAYOUT_SWIFT, SWIFT_SOURCE, PLIST_SOURCE, BUILD_SOURCE, TESTS_SOURCE } from "../lib/sources";

type Lang = "swift" | "xml" | "sh";

interface FileDef {
  name: string;
  lang: Lang;
  code: string;
  hint: string;
}

const FILES: FileDef[] = [
  { name: "Layout.swift", lang: "swift", code: LAYOUT_SWIFT, hint: "чистое ядро — покрыто тестами" },
  { name: "main.swift", lang: "swift", code: SWIFT_SOURCE, hint: "настройки, хоткей, звук, «квик-квик», смена раскладки" },
  { name: "Info.plist", lang: "xml", code: PLIST_SOURCE, hint: "иконка → ярлык в Launchpad" },
  { name: "build.sh", lang: "sh", code: BUILD_SOURCE, hint: "тесты + сборка .app из терминала" },
  { name: "Tests.swift", lang: "swift", code: TESTS_SOURCE, hint: "44 юнит-теста, без XCTest" },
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

export default function CodeSection() {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const file = FILES[tab];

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
        title="Один файл Swift. Вся утилита."
        lead="Полный исходник нативного приложения v1.1: строка меню, настраиваемый глобальный хоткей, звук, эффект перепечатывания, автозапуск через SMAppService, юнит-тесты. Пять файлов — и сборка за минуту."
      />

      <Reveal>
        <div className="rounded-xl border border-ink-600 bg-ink-950 overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          {/* tabs */}
          <div className="flex items-center gap-1 px-3 h-12 border-b border-ink-700 bg-ink-800 overflow-x-auto">
            {FILES.map((f, i) => (
              <button
                key={f.name}
                onClick={() => setTab(i)}
                className={`shrink-0 font-mono text-[12.5px] px-3.5 py-1.5 rounded-md transition-all ${
                  i === tab
                    ? "bg-ink-950 text-brass-300 border border-ink-600"
                    : "text-mist-400 hover:text-mist-100 border border-transparent"
                }`}
              >
                {f.name}
              </button>
            ))}
            <span className="ml-auto hidden sm:block font-mono text-[11px] text-mist-500 pr-2">{file.hint}</span>
          </div>

          {/* code */}
          <div className="term-scroll overflow-auto max-h-[560px]">
            <pre className="min-w-max px-0 py-4 font-mono text-[12.5px] leading-[1.7]">
              {lines.map((line, i) => (
                <div key={i} className="flex hover:bg-ink-850/70 px-4">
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
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8.5 3.5 3.5L13 4.5" /></svg>
                  Скопировано
                </>
              ) : (
                <>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></svg>
                  Копировать {file.name}
                </>
              )}
            </button>
            <button
              onClick={() => download(file.name, file.code)}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium border border-ink-600 text-mist-200 hover:border-jade-500/60 hover:text-jade-300 transition-all active:translate-y-px"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" /><path d="M2.5 13.5h11" /></svg>
              Скачать
            </button>
            <span className="ml-auto font-mono text-[11px] text-mist-500">
              {lines.length} строк · swift 5.9 · macOS 13+
            </span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

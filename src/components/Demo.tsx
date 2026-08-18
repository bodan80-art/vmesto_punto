import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { convertWord, flipWordAt, type Direction } from "../lib/layout";

interface DemoProps {
  paused: boolean;
  flipCount: number;
  onFlip: () => void;
  onKey: (key: string) => void;
  resetToken: number;
}

interface LogEntry {
  id: number;
  time: string;
  from?: string;
  to?: string;
  direction?: Direction;
  note?: string;
  kind: "flip" | "pause" | "noop";
}

const SAMPLES = ["ghbdtn", "привет", "rfr ltkf", "cnhfyysq", "ЙЦУКЕН"];

let logId = 1;

export default function Demo({ paused, flipCount, onFlip, onKey, resetToken }: DemoProps) {
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [flash, setFlash] = useState(0);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.userAgent);

  useEffect(() => {
    if (resetToken > 0) {
      setLog([]);
      setValue("");
      setCaret(0);
    }
  }, [resetToken]);

  const pushLog = (entry: Omit<LogEntry, "id" | "time">) => {
    const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setLog((prev) => [{ id: logId++, time, ...entry }, ...prev].slice(0, 40));
  };

  const doFlip = () => {
    const ta = taRef.current;
    const pos = ta ? ta.selectionStart ?? value.length : value.length;
    if (paused) {
      pushLog({ kind: "pause", note: "перехват на паузе — конвертация отключена" });
      return;
    }
    const res = flipWordAt(value, pos);
    if (!res) {
      pushLog({ kind: "noop", note: "нет слова под курсором или конвертировать нечего" });
      return;
    }
    setValue(res.text);
    setCaret(res.caret);
    requestAnimationFrame(() => {
      if (ta) {
        ta.focus();
        ta.setSelectionRange(res.caret, res.caret);
      }
    });
    setFlash((f) => f + 1);
    onFlip();
    pushLog({ kind: "flip", from: res.from, to: res.result, direction: res.direction });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey && e.altKey) || (e.ctrlKey && e.altKey)) {
      e.preventDefault();
      doFlip();
      return;
    }
    if (e.key.length === 1) onKey(e.key);
  };

  const onInput = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    setCaret(e.target.selectionStart ?? e.target.value.length);
  };

  // живой предпросмотр: что случится с последним словом прямо сейчас
  const preview = (() => {
    const before = value.slice(0, caret);
    const m = before.match(/\S+$/);
    if (!m) return null;
    const { result, direction } = convertWord(m[0]);
    if (result === m[0]) return null;
    return { from: m[0], to: result, direction };
  })();

  const hotkey = isMac ? "⌘⌥" : "Ctrl+Alt";

  return (
    <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-5">
      {/* окно-редактор */}
      <div className="relative rounded-xl border border-ink-600 bg-ink-850 shadow-[0_30px_80px_rgba(0,0,0,0.45)] overflow-hidden">
        {flash > 0 && <div key={flash} className="flash-ring absolute inset-0 rounded-xl pointer-events-none z-10" />}
        <div className="flex items-center gap-2 px-4 h-11 border-b border-ink-700 bg-ink-800">
          <span className="w-3 h-3 rounded-full bg-[#ff6159] border border-black/20" />
          <span className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-black/20" />
          <span className="w-3 h-3 rounded-full bg-[#28c840] border border-black/20" />
          <span className="ml-3 font-mono text-[11px] text-mist-500 tracking-wide">
            песочница — представьте, что это «Заметки» или Slack
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${paused ? "bg-brass-400" : "bg-jade-400 pulse-dot"}`} />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-400">
              {paused ? "пауза" : "listening"}
            </span>
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <textarea
            ref={taRef}
            value={value}
            onChange={onInput}
            onKeyDown={onKeyDown}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
            placeholder={`Наберите ghbdtn и нажмите ${hotkey}…`}
            spellCheck={false}
            className="w-full h-40 sm:h-48 resize-none bg-transparent outline-none text-[17px] sm:text-lg leading-relaxed text-mist-100 placeholder:text-mist-500 font-body caret-brass-400"
          />

          {/* панель под полем */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={doFlip}
              className="group inline-flex items-center gap-2 rounded-lg bg-brass-400 px-4 py-2 text-sm font-semibold text-ink-950 transition-all hover:bg-brass-300 active:translate-y-px shadow-[0_6px_20px_rgba(255,180,84,0.25)]"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6.5h8.5M9 3.5l3 3-3 3" />
                <path d="M13 9.5H4.5M7 6.5l-3 3 3 3" opacity="0.55" />
              </svg>
              Перевернуть слово
              <span className="font-mono text-[11px] font-medium text-ink-950/70 bg-ink-950/10 rounded px-1.5 py-0.5">{hotkey}</span>
            </button>

            <div className="flex flex-wrap gap-1.5">
              {SAMPLES.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    const next = value ? `${value.replace(/\s+$/, "")} ${s}` : s;
                    setValue(next);
                    setCaret(next.length);
                    requestAnimationFrame(() => {
                      const ta = taRef.current;
                      if (ta) { ta.focus(); ta.setSelectionRange(next.length, next.length); }
                    });
                  }}
                  className="font-mono text-[12px] px-2.5 py-1.5 rounded-md border border-ink-600 text-mist-300 hover:border-jade-500/60 hover:text-jade-300 hover:-translate-y-px transition-all"
                  title="Вставить пример"
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="ml-auto font-mono text-[12px] text-mist-400">
              переворотов: <span className="text-brass-300 font-semibold tabular-nums">{flipCount}</span>
            </div>
          </div>

          {/* живой предпросмотр */}
          <div className="mt-4 rounded-lg border border-ink-700 bg-ink-900/70 px-4 py-3 flex items-center gap-3 min-h-[52px]">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist-500 shrink-0">сейчас</span>
            {preview ? (
              <div className="flex items-center gap-3 font-mono text-sm sm:text-[15px] overflow-hidden">
                <span className={`truncate max-w-[40vw] ${preview.direction === "en→ru" ? "text-brass-300" : "text-jade-300"}`}>{preview.from}</span>
                <svg width="20" height="10" viewBox="0 0 20 10" className="shrink-0 text-mist-500" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M1 5h16M13 1.5 17 5l-4 3.5" />
                </svg>
                <span className={`truncate max-w-[40vw] ${preview.direction === "en→ru" ? "text-jade-300" : "text-brass-300"}`}>{preview.to}</span>
                <span className="ml-auto shrink-0 text-[10px] uppercase tracking-[0.15em] px-2 py-1 rounded border border-ink-600 text-mist-400">
                  {preview.direction}
                </span>
              </div>
            ) : (
              <span className="text-sm text-mist-500">начните печатать — покажу, во что превратится последнее слово</span>
            )}
          </div>
        </div>
      </div>

      {/* журнал перехвата */}
      <div className="rounded-xl border border-ink-600 bg-ink-950/80 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 h-11 border-b border-ink-700 bg-ink-800">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mist-400">журнал перехвата</span>
          <span className="font-mono text-[10px] text-mist-500">tail -f layoutflip.log</span>
        </div>
        <div className="term-scroll flex-1 overflow-y-auto max-h-[340px] lg:max-h-none p-3 font-mono text-[12px] leading-relaxed">
          {log.length === 0 && (
            <p className="text-mist-500 px-1 py-2">
              <span className="text-jade-400">$</span> события появятся здесь…
            </p>
          )}
          <ul className="space-y-1">
            {log.map((entry) => (
              <li key={entry.id} className="log-in flex items-start gap-2 px-1 py-0.5 rounded hover:bg-ink-800/60">
                <span className="text-mist-500 shrink-0 tabular-nums">{entry.time}</span>
                {entry.kind === "flip" && entry.from && entry.to && (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className={entry.direction === "en→ru" ? "text-brass-300" : "text-jade-300"}>«{entry.from}»</span>
                    <span className="text-mist-500">→</span>
                    <span className={entry.direction === "en→ru" ? "text-jade-300" : "text-brass-300"}>«{entry.to}»</span>
                    <span className="text-[10px] text-mist-500 border border-ink-600 rounded px-1">{entry.direction}</span>
                  </span>
                )}
                {entry.kind !== "flip" && (
                  <span className={entry.kind === "pause" ? "text-brass-400" : "text-mist-400"}>{entry.note}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

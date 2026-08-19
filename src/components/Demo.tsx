import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { convertWord, flipWordAt, KEY_TO_RU, RU_TO_KEY, type Direction } from "../lib/layout";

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
  kind: "flip" | "pause" | "noop" | "layout";
}

type LayoutId = "ru" | "en";

const SAMPLES = ["ghbdtn", "привет", "rfr ltkf", "cnhfyysq", "ЙЦУКЕН"];
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// В песочницах iframe localStorage может быть запрещён — не даём странице упасть.
function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* приватный режим / песочница — просто не сохранится */
  }
}

let logId = 1;

// ---------- тихий «щелчок» на WebAudio (как Tink в macOS) ----------
let audioCtx: AudioContext | null = null;
function tick(enabled: boolean, freq: number, gain: number, dur: number) {
  if (!enabled) return;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audioCtx = audioCtx ?? new Ctor();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch {
    /* без звука — не страшно */
  }
}

export default function Demo({ paused, flipCount, onFlip, onKey, resetToken }: DemoProps) {
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [flash, setFlash] = useState(0);
  const [busy, setBusy] = useState(false);
  const [soundOn, setSoundOn] = useState(() => storageGet("lf:sound") !== "0");
  const [retypeOn, setRetypeOn] = useState(() => storageGet("lf:retype") !== "0");
  const [autoSwitch, setAutoSwitch] = useState(() => storageGet("lf:autoswitch") !== "0");
  const [layout, setLayout] = useState<LayoutId | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const animToken = useRef(0);
  const busyRef = useRef(false);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.userAgent);

  useEffect(() => {
    try {
      localStorage.setItem("lf:sound", soundOn ? "1" : "0");
      localStorage.setItem("lf:retype", retypeOn ? "1" : "0");
      localStorage.setItem("lf:autoswitch", autoSwitch ? "1" : "0");
    } catch {
      /* приватный режим — настройки не сохранятся */
    }
  }, [soundOn, retypeOn, autoSwitch]);

  useEffect(() => {
    if (resetToken > 0) {
      animToken.current++;
      busyRef.current = false;
      setLog([]);
      setValue("");
      setCaret(0);
      setBusy(false);
      setLayout(null);
    }
  }, [resetToken]);

  const pushLog = (entry: Omit<LogEntry, "id" | "time">) => {
    const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setLog((prev) => [{ id: logId++, time, ...entry }, ...prev].slice(0, 40));
  };

  /** «Квик-квик»: быстро стереть старое слово и напечатать новое. */
  const playRetype = async (before: string, tail: string, from: string, to: string, finalCaret: number) => {
    const token = ++animToken.current;
    busyRef.current = true;
    setBusy(true);
    // стираем посимвольно
    for (let len = from.length; len >= 0; len--) {
      if (animToken.current !== token) return;
      const next = before + from.slice(0, len) + tail;
      setValue(next);
      setCaret(before.length + len);
      if (len > 0) tick(soundOn, 820 + len * 14, 0.018, 0.02);
      await wait(14);
    }
    // печатаем новое посимвольно
    for (let i = 1; i <= to.length; i++) {
      if (animToken.current !== token) return;
      const next = before + to.slice(0, i) + tail;
      setValue(next);
      setCaret(before.length + i);
      tick(soundOn, 1650 + (i % 5) * 60, 0.022, 0.02);
      await wait(22);
    }
    if (animToken.current !== token) return;
    setCaret(finalCaret);
    busyRef.current = false;
    setBusy(false);
  };

  const doFlip = async () => {
    if (busy || busyRef.current) return;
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

    const startIdx = pos - res.from.length;
    const before = value.slice(0, startIdx);
    const tail = value.slice(pos);

    setFlash((f) => f + 1);
    onFlip();
    pushLog({ kind: "flip", from: res.from, to: res.result, direction: res.direction });

    // как в нативной версии: после конвертации раскладка ввода переключается
    if (autoSwitch) {
      const next: LayoutId = res.direction === "en→ru" ? "ru" : "en";
      setLayout(next);
      pushLog({ kind: "layout", note: `раскладка ввода → ${next === "ru" ? "РУССКАЯ" : "АНГЛИЙСКАЯ"}` });
    }

    if (retypeOn) {
      await playRetype(before, tail, res.from, res.result, res.caret);
      tick(soundOn, 940, 0.05, 0.08); // финальный мягкий «ток»
    } else {
      setValue(res.text);
      setCaret(res.caret);
      tick(soundOn, 1250, 0.05, 0.06); // одиночный щелчок, как Tink
      requestAnimationFrame(() => {
        if (ta) {
          ta.focus();
          ta.setSelectionRange(res.caret, res.caret);
        }
      });
    }
  };

  const insertAtCaret = (ch: string) => {
    const ta = taRef.current;
    const start = ta ? ta.selectionStart ?? caret : caret;
    const end = ta ? ta.selectionEnd ?? start : start;
    const next = value.slice(0, start) + ch + value.slice(end);
    const pos = start + ch.length;
    setValue(next);
    setCaret(pos);
    requestAnimationFrame(() => {
      if (ta) {
        ta.focus();
        ta.setSelectionRange(pos, pos);
      }
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey && e.altKey) || (e.ctrlKey && e.altKey)) {
      e.preventDefault();
      void doFlip();
      return;
    }
    if (layout && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // имитация переключённой раскладки ОС: физические клавиши дают буквы новой раскладки
      const lower = e.key.toLowerCase();
      const mapped = layout === "ru" ? KEY_TO_RU[lower] : RU_TO_KEY[lower];
      const ch = mapped ? (e.key === lower ? mapped : mapped.toUpperCase()) : e.key;
      e.preventDefault();
      insertAtCaret(ch);
      onKey(ch);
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
          <span className="ml-3 font-mono text-[11px] text-mist-500 tracking-wide hidden sm:block">
            песочница — представьте, что это «Заметки» или Slack
          </span>
          <span className="ml-auto flex items-center gap-3">
            {/* настройки эффекта */}
            <span className="flex items-center gap-1">
              <button
                onClick={() => setSoundOn((v) => !v)}
                aria-pressed={soundOn}
                title={soundOn ? "Щелчок включён" : "Щелчок выключен"}
                className={`p-1.5 rounded-md border transition-all ${
                  soundOn ? "border-brass-500/40 text-brass-300 bg-brass-500/10" : "border-ink-600 text-mist-500 hover:text-mist-300"
                }`}
              >
                {soundOn ? (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 6v4h2.5L8.5 13V3L5 6H2.5Z" fill="currentColor" stroke="none" />
                    <path d="M10.8 5.5a3.5 3.5 0 0 1 0 5" />
                    <path d="M12.6 3.8a6 6 0 0 1 0 8.4" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 6v4h2.5L8.5 13V3L5 6H2.5Z" fill="currentColor" stroke="none" />
                    <path d="m10.8 6.2 3.6 3.6M14.4 6.2l-3.6 3.6" />
                  </svg>
                )}
              </button>
              <button
                onClick={() => setRetypeOn((v) => !v)}
                aria-pressed={retypeOn}
                title={retypeOn ? "Эффект «стереть и напечатать» включён" : "Мгновенная вставка"}
                className={`p-1.5 rounded-md border transition-all ${
                  retypeOn ? "border-jade-500/40 text-jade-300 bg-jade-500/10" : "border-ink-600 text-mist-500 hover:text-mist-300"
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2.5h8M6 6h8M6 9.5h5" opacity="0.55" />
                  <path d="m2 10.5 2.7 2.7a1 1 0 0 0 1.4 0l3-3a1 1 0 0 0 0-1.4l-2.7-2.7a1 1 0 0 0-1.4 0l-3 3a1 1 0 0 0 0 1.4Z" fill="currentColor" fillOpacity="0.15" />
                </svg>
              </button>
              <button
                onClick={() => setAutoSwitch((v) => !v)}
                aria-pressed={autoSwitch}
                title={autoSwitch ? "После конвертации раскладка ввода переключается на целевую" : "Раскладка ввода не меняется"}
                className={`p-1.5 rounded-md border transition-all ${
                  autoSwitch ? "border-brass-500/40 text-brass-300 bg-brass-500/10" : "border-ink-600 text-mist-500 hover:text-mist-300"
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1.5" y="4" width="13" height="8" rx="1.5" />
                  <path d="M3.5 6.5h1M6 6.5h1M8.5 6.5h1M11 6.5h1.5M3.5 9.5h.5M5.5 9.5h5M12 9.5h.5" />
                </svg>
              </button>
            </span>
            {layout && (
              <button
                onClick={() => {
                  setLayout((l) => (l === "ru" ? "en" : "ru"));
                  tick(soundOn, 700, 0.04, 0.05);
                }}
                title="Текущая раскладка ввода после конвертации. Клик — переключить вручную (имитация ⌃Space)"
                className="font-mono text-[10px] tracking-[0.14em] px-2 py-1 rounded-md border border-brass-500/40 text-brass-300 bg-brass-500/10 hover:bg-brass-500/25 transition-colors"
              >
                раскладка: {layout === "ru" ? "РУС" : "ENG"}
              </button>
            )}
            <span className="flex items-center gap-1.5">
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${paused ? "bg-brass-400" : "bg-jade-400 pulse-dot"}`} />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-400">
                {paused ? "пауза" : busy ? "печатаю…" : "listening"}
              </span>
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
              onClick={() => void doFlip()}
              disabled={busy}
              className={`group inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:translate-y-px shadow-[0_6px_20px_rgba(255,180,84,0.25)] ${
                busy ? "bg-brass-400/60 text-ink-950/60 cursor-wait" : "bg-brass-400 text-ink-950 hover:bg-brass-300"
              }`}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6.5h8.5M9 3.5l3 3-3 3" />
                <path d="M13 9.5H4.5M7 6.5l-3 3 3 3" opacity="0.55" />
              </svg>
              {busy ? "Перепечатываю…" : "Перевернуть слово"}
              <span className="font-mono text-[11px] font-medium text-ink-950/70 bg-ink-950/10 rounded px-1.5 py-0.5">{hotkey}</span>
            </button>

            <div className="flex flex-wrap gap-1.5">
              {SAMPLES.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    if (busy) return;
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

          <p className="mt-3 text-[12px] text-mist-500 flex items-center gap-2">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="shrink-0 text-mist-500">
              <circle cx="8" cy="8" r="6.5" />
              <path d="M8 7.2v3.6M8 5v.2" />
            </svg>
            Кнопки справа в шапке окна: звук щелчка, эффект «стереть → напечатать» и смена раскладки после конвертации — как в настройках нативной утилиты. После конвертации клавиши печатают уже в новой раскладке (бейдж «раскладка: РУС/ENG»).
          </p>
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
                  <span className={entry.kind === "pause" ? "text-brass-400" : entry.kind === "layout" ? "text-jade-300" : "text-mist-400"}>
                    {entry.kind === "layout" && <span className="text-mist-500">⇄ </span>}
                    {entry.note}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import MenuBar from "./components/MenuBar";
import Keyboard from "./components/Keyboard";
import Demo from "./components/Demo";
import HowItWorks from "./components/HowItWorks";
import Rules from "./components/Rules";
import CodeSection, { MAC_FILES, WIN_FILES, type PlatformDef } from "./components/CodeSection";
import Install from "./components/Install";
import Report from "./components/Report";
import Faq from "./components/Faq";
import QuickStart from "./components/QuickStart";
import Footer from "./components/Footer";
import Reveal from "./components/Reveal";
import SectionHead from "./components/SectionHead";
import { EXAMPLES } from "./lib/layout";
import { downloadMacApp } from "./lib/appBundle";

const COUNT_KEY = "layoutflip-count";

function readCount(): number {
  try {
    return Number(localStorage.getItem(COUNT_KEY)) || 0;
  } catch {
    return 0;
  }
}

function CheckChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-mist-300">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="text-jade-500 shrink-0">
        <path d="m2.5 7.5 3 3 6-7" />
      </svg>
      {label}
    </span>
  );
}

function Hero({ lastKey }: { lastKey: string | null }) {
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.userAgent);
  return (
    <section className="pt-24 sm:pt-28 pb-16 sm:pb-20">
      <div className="grid lg:grid-cols-[1.06fr_0.94fr] gap-12 lg:gap-10 items-center">
        <div>
          <Reveal>
            <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.28em] text-brass-400">
              фоновый резидент · macOS 13+ и windows 11 · офлайн, без подписок
            </p>
          </Reveal>
          <Reveal delay={90}>
            <h1 className="mt-6 font-display font-extrabold tracking-tight leading-[1.06] text-[clamp(2rem,5.4vw,3.9rem)]">
              Набрали{" "}
              <span className="flip-stack text-brass-300">
                <span className="flip-a">«ghbdtn»?</span>
                <span className="flip-b text-jade-300">«привет»?</span>
              </span>
              <br />
              Жмёте <span className="inline-flex items-center gap-1.5 align-middle"><kbd className="kbd kbd-lg">⌘</kbd><kbd className="kbd kbd-lg">⌥</kbd></span>{" "}
              — и слово перевёрнуто.
            </h1>
          </Reveal>
          <Reveal delay={180}>
            <p className="mt-7 max-w-xl text-mist-300 text-base sm:text-lg leading-relaxed">
              LayoutFlip висит в фоне macOS и не отсвечивает: без окон, без иконки в Dock, с автозапуском при входе.
              Одно нажатие <span className="text-mist-100 font-medium">⌘⌥</span> — и последнее набранное слово конвертируется
              в противоположную раскладку: русское — в английскую, английское — в русскую.
            </p>
          </Reveal>
          <Reveal delay={260}>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                onClick={() => void downloadMacApp()}
                className="group inline-flex items-center gap-2.5 rounded-lg bg-brass-400 px-6 py-3.5 font-semibold text-ink-950 transition-all hover:bg-brass-300 hover:-translate-y-0.5 active:translate-y-0 shadow-[0_10px_30px_rgba(255,180,84,0.28)]"
              >
                <svg className="transition-transform group-hover:translate-y-0.5" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" />
                  <path d="M2.5 13.5h11" />
                </svg>
                Скачать LayoutFlip.app
              </button>
              <a
                href="#demo"
                className="inline-flex items-center gap-2.5 rounded-lg border border-ink-600 px-6 py-3.5 font-medium text-mist-200 transition-all hover:border-jade-500/60 hover:text-jade-300 hover:-translate-y-0.5 active:translate-y-0"
              >
                Попробовать прямо здесь
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 2.5v10M4 9l4 4 4-4" />
                </svg>
              </a>
            </div>
            <p className="mt-3 text-[12.5px] text-mist-500">
              Готовый файл программы: перетащить в «Программы» → запустить → забыть.{" "}
              <a href="#install" className="text-mist-300 underline decoration-ink-600 underline-offset-4 hover:text-brass-300 transition-colors">Версия для Windows 11</a>
            </p>
          </Reveal>
          <Reveal delay={340}>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3">
              <CheckChip label="0 окон и уведомлений" />
              <CheckChip label="нет иконки в Dock" />
              <CheckChip label="буфер обмена не трогается" />
              <CheckChip label={isMac ? "⌘⌥ — системно, везде" : "хоткей работает в любом приложении"} />
            </div>
          </Reveal>
        </div>

        <Reveal delay={200}>
          <div className="relative rounded-2xl border border-ink-600 bg-gradient-to-b from-ink-800 to-ink-850 p-5 sm:p-7 shadow-[0_40px_100px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between mb-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-mist-400">ЙЦУКЕН ⇄ QWERTY</span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-mist-500">
                <span className="w-1.5 h-1.5 rounded-full bg-brass-400 inline-block" /> ru
                <span className="w-1.5 h-1.5 rounded-full bg-jade-400 inline-block ml-2" /> en
              </span>
            </div>
            <Keyboard activeKey={lastKey} />
            <div className="mt-6 pt-4 border-t border-ink-700 flex items-center justify-between font-mono text-[10.5px] text-mist-500">
              <span>процесс: LayoutFlip · ~1,8 МБ</span>
              <span>клавиши переворачиваются сами</span>
            </div>
            <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-tr from-brass-500/10 via-transparent to-jade-500/10" aria-hidden="true" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Marquee() {
  const items = [...EXAMPLES, ...EXAMPLES];
  return (
    <div className="marquee relative border-y border-ink-700 bg-ink-950/70 overflow-hidden py-3.5 select-none" aria-hidden="true">
      <div className="marquee-track items-center gap-8 pr-8">
        {items.map(([from, to], i) => (
          <span key={i} className="flex items-center gap-8 shrink-0">
            <span className="flex items-center gap-3 font-mono text-[13px]">
              <span className="text-brass-300">{from}</span>
              <svg width="18" height="9" viewBox="0 0 18 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="text-mist-500">
                <path d="M1 4.5h14M11.5 1 16 4.5 11.5 8" />
              </svg>
              <span className="text-jade-300">{to}</span>
            </span>
            <span className="w-1 h-1 rotate-45 bg-ink-600 inline-block" />
          </span>
        ))}
      </div>
    </div>
  );
}

const PLATFORMS: PlatformDef[] = [
  {
    id: "mac",
    label: "macOS",
    tagline: "Swift · строка меню · SMAppService",
    files: MAC_FILES,
  },
  {
    id: "win",
    label: "Windows 11",
    tagline: "AutoHotkey v2 · трей · winget",
    files: WIN_FILES,
  },
];

/** Страховка от «белой страницы»: любая ошибка рендера показывает понятную панель. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-ink-900 px-6">
          <div className="max-w-lg rounded-xl border border-ember-400/40 bg-ink-850 p-8 text-center">
            <p className="font-display text-xl font-bold text-mist-100">Страница споткнулась</p>
            <p className="mt-3 text-sm text-mist-400 leading-relaxed">
              Что-то пошло не так при отрисовке. Обновите страницу — обычно это лечится перезагрузкой.
            </p>
            <p className="mt-4 font-mono text-[11px] text-mist-500 break-all">{String(this.state.error)}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-brass-400 px-5 py-2.5 text-sm font-bold text-ink-950 hover:bg-brass-300 transition-colors"
            >
              Обновить страницу
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppInner() {
  const [paused, setPaused] = useState(false);
  const [flipCount, setFlipCount] = useState(readCount);
  const [resetToken, setResetToken] = useState(0);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const keyTimer = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(COUNT_KEY, String(flipCount));
    } catch {
      /* приватный режим — не страшно */
    }
  }, [flipCount]);

  const onKey = useCallback((key: string) => {
    setLastKey(key);
    if (keyTimer.current) window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => setLastKey(null), 420);
  }, []);

  return (
    <div className="relative min-h-screen font-body">
      {/* ambient background */}
      <div className="fixed inset-0 z-0" aria-hidden="true">
        <div className="absolute inset-0 bg-grid" />
        <div className="absolute -top-32 -left-24 w-[56rem] h-[38rem] glow-brass drift-a" />
        <div className="absolute top-[38rem] -right-40 w-[52rem] h-[40rem] glow-jade drift-b" />
        <div className="absolute bottom-[-12rem] left-[18%] w-[44rem] h-[30rem] glow-brass opacity-50 drift-b" />
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-brass-500/50 to-transparent" />
      </div>
      <div className="noise" aria-hidden="true" />

      <MenuBar
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        onResetStats={() => {
          setFlipCount(0);
          setResetToken((t) => t + 1);
        }}
      />

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
        <Hero lastKey={lastKey} />
      </main>

      <Marquee />

      <QuickStart />

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 space-y-24 sm:space-y-32 py-24 sm:py-28">
        <section id="demo" className="scroll-mt-24">
          <SectionHead
            index="01"
            title="Песочница: так это ощущается в жизни"
            lead="Печатайте в поле — по-русски или по-английски, — затем нажмите ⌘⌥ (на не-Mac — Ctrl+Alt). Слово перед курсором перевернётся, раскладка ввода переключится на целевую, и следующие клавиши будут печатать уже в ней. События — в журнале."
          />
          <Reveal>
            <Demo
              paused={paused}
              flipCount={flipCount}
              onFlip={() => setFlipCount((c) => c + 1)}
              onKey={onKey}
              resetToken={resetToken}
            />
          </Reveal>
        </section>

        <HowItWorks />
        <Rules />
        <CodeSection platforms={PLATFORMS} />
        <Install />
        <Report />
        <Faq />
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}

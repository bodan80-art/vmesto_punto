import { useEffect, useRef, useState } from "react";
import { downloadMacApp } from "../lib/appBundle";

interface MenuBarProps {
  paused: boolean;
  onTogglePause: () => void;
  onResetStats: () => void;
}

function AppleMark() {
  return (
    <svg width="13" height="15" viewBox="0 0 13 15" fill="currentColor" aria-hidden="true">
      <path d="M9.1 1.2c.55-.7 1.5-.9 1.5-.9s.15.95-.4 1.65c-.58.73-1.45.93-1.45.93s-.2-.98.35-1.68Z" opacity="0.85" />
      <path d="M10.9 4.6c-.9-.1-1.7.5-2.2.5-.5 0-1.3-.5-2.1-.5-1.1 0-2.2.65-2.8 1.65-1.2 2.05-.3 5.1.85 6.8.6.85 1.3 1.8 2.2 1.75.9-.03 1.2-.55 2.25-.55 1.05 0 1.3.55 2.25.53.95-.02 1.55-.85 2.15-1.7.65-.95.9-1.9.92-1.95-.02-.01-1.75-.7-1.77-2.7-.02-1.65 1.35-2.45 1.4-2.5-.75-1.1-1.9-1.22-2.3-1.23Z" />
    </svg>
  );
}

export default function MenuBar({ paused, onTogglePause, onResetStats }: MenuBarProps) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const time = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

  return (
    <header className="fixed top-0 inset-x-0 z-50">
      <div className="h-9 px-3 sm:px-5 flex items-center gap-4 text-[13px] bg-ink-950/85 backdrop-blur-md border-b border-ink-700/70 text-mist-200">
        {/* app menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors ${open ? "bg-ink-700 text-mist-100" : "hover:bg-ink-800"}`}
            aria-expanded={open}
          >
            <span className="text-mist-100"><AppleMark /></span>
            <span className="font-semibold tracking-tight">LayoutFlip</span>
          </button>
          {open && (
            <div className="menu-in absolute left-0 top-full mt-1.5 w-64 rounded-lg border border-ink-600 bg-ink-850/97 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.55)] py-1.5 text-[13px]">
              <button
                onClick={() => { onTogglePause(); }}
                className="w-full flex items-center justify-between px-3.5 py-1.5 hover:bg-ink-700 transition-colors text-left"
              >
                <span>{paused ? "Возобновить перехват" : "Пауза"}</span>
                <span className={`font-mono text-[11px] ${paused ? "text-brass-400" : "text-jade-400"}`}>{paused ? "выкл" : "⌘⌥"}</span>
              </button>
              <button
                onClick={onResetStats}
                className="w-full flex items-center justify-between px-3.5 py-1.5 hover:bg-ink-700 transition-colors text-left"
              >
                <span>Сбросить статистику</span>
                <span className="font-mono text-[11px] text-mist-500">0</span>
              </button>
              <div className="my-1.5 border-t border-ink-700" />
              <div className="px-3.5 py-1 flex items-center justify-between text-mist-400">
                <span>Горячая клавиша</span>
                <span className="flex gap-1">
                  <kbd className="kbd">⌘</kbd><kbd className="kbd">⌥</kbd>
                </span>
              </div>
              <div className="px-3.5 py-1 flex items-center justify-between text-mist-500">
                <span>Версия</span>
                <span className="font-mono text-[11px]">1.0.2 · macOS 13+</span>
              </div>
            </div>
          )}
        </div>

        {/* nav */}
        <nav className="hidden md:flex items-center gap-1 text-mist-300">
          {[
            ["Демо", "#demo"],
            ["Как работает", "#how"],
            ["Исходник", "#code"],
            ["Установка", "#install"],
          ].map(([label, href]) => (
            <a key={href} href={href} className="px-2.5 py-0.5 rounded hover:bg-ink-800 hover:text-mist-100 transition-colors">
              {label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={() => void downloadMacApp()}
            title="Скачать готовый файл программы LayoutFlip.app для Mac"
            className="group flex items-center gap-1.5 rounded-md bg-brass-400 px-2.5 py-1 text-[12px] font-bold text-ink-950 hover:bg-brass-300 active:translate-y-px transition-all shadow-[0_4px_14px_rgba(255,180,84,0.3)]"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2" />
              <path d="M2.5 13.5h11" />
            </svg>
            <span className="hidden sm:inline">Скачать .app</span>
            <span className="sm:hidden">.app</span>
          </button>
          <span className="hidden md:flex items-center gap-1" title="Глобальный хоткей утилиты">
            <kbd className="kbd">⌘</kbd>
            <kbd className="kbd">⌥</kbd>
          </span>
          <span className="hidden xl:flex items-center gap-1.5 font-mono text-[11px] text-mist-400">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${paused ? "bg-brass-400" : "bg-jade-400 pulse-dot"}`} />
            {paused ? "пауза" : "перехват активен"}
          </span>
          <span className="font-mono text-[12px] text-mist-200 tabular-nums">{time}</span>
        </div>
      </div>
    </header>
  );
}

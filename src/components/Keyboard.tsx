import type { CSSProperties } from "react";
import { KEY_ROWS } from "../lib/layout";

interface KeyboardProps {
  activeKey?: string | null;
  compact?: boolean;
}

/**
 * Виртуальная клавиатура ЙЦУКЕН/QWERTY.
 * Клавиши периодически «переворачиваются», показывая обе раскладки;
 * activeKey подсвечивает клавишу, которую сейчас нажали в песочнице.
 */
export default function Keyboard({ activeKey, compact = false }: KeyboardProps) {
  const norm = (k: string | null | undefined) => (k ? k.toLowerCase() : null);
  const hit = norm(activeKey);

  return (
    <div className="flex flex-col gap-1.5 sm:gap-2" aria-hidden="true">
      {KEY_ROWS.map((row, ri) => (
        <div key={ri} className="flex justify-center gap-1.5 sm:gap-2" style={{ paddingLeft: ri === 3 ? "9%" : ri === 2 ? "5%" : ri === 1 ? "3%" : 0 }}>
          {row.map((key) => {
            const isActive = hit === key.ru.toLowerCase() || hit === key.en.toLowerCase();
            const delay = `${((ri * 13 + key.en.charCodeAt(0) * 7) % 90) / 10}s`;
            return (
              <div
                key={key.en}
                className={`keycap ${compact ? "w-7 h-7 sm:w-9 sm:h-9" : "w-8 h-8 sm:w-11 sm:h-11"} ${isActive ? "is-hit" : ""}`}
              >
                <div className="key-inner" style={{ "--flip-delay": delay } as CSSProperties}>
                  <div className="key-face">
                    <span className={`font-display ${compact ? "text-[10px] sm:text-xs" : "text-xs sm:text-sm"} font-bold text-brass-300`}>
                      {key.ru}
                    </span>
                    <span className={`absolute ${compact ? "bottom-[3px] right-[4px] text-[7px] sm:text-[8px]" : "bottom-0.5 right-1 text-[8px] sm:text-[9px]"} font-mono text-mist-500`}>
                      {key.en}
                    </span>
                  </div>
                  <div className="key-face back">
                    <span className={`font-mono ${compact ? "text-[10px] sm:text-xs" : "text-xs sm:text-sm"} font-semibold text-jade-300`}>
                      {key.en}
                    </span>
                    <span className={`absolute ${compact ? "bottom-[3px] right-[4px] text-[7px] sm:text-[8px]" : "bottom-0.5 right-1 text-[8px] sm:text-[9px]"} font-display text-mist-500`}>
                      {key.ru}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
      <div className="flex justify-center gap-1.5 sm:gap-2 mt-0.5">
        <div className="keycap h-8 sm:h-10 flex-1 max-w-[52%]">
          <div className="key-face">
            <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.3em] text-mist-500 uppercase">space</span>
          </div>
        </div>
      </div>
    </div>
  );
}

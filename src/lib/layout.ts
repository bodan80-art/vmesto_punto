// Ядро конвертации ЙЦУКЕН ↔ QWERTY — та же таблица, что и в нативной версии.

export const RU_TO_KEY: Record<string, string> = {
  й: "q", ц: "w", у: "e", к: "r", е: "t", н: "y", г: "u", ш: "i", щ: "o", з: "p", х: "[", ъ: "]",
  ф: "a", ы: "s", в: "d", а: "f", п: "g", р: "h", о: "j", л: "k", д: "l", ж: ";", э: "'",
  я: "z", ч: "x", с: "c", м: "v", и: "b", т: "n", ь: "m", б: ",", ю: ".", ё: "`",
};

export const KEY_TO_RU: Record<string, string> = Object.fromEntries(
  Object.entries(RU_TO_KEY).map(([ru, en]) => [en, ru]),
);

const CYRILLIC = /[\u0400-\u04FF]/;
const LATIN = /[A-Za-z]/;

export type Direction = "ru→en" | "en→ru";

export interface FlipResult {
  result: string;
  direction: Direction;
}

/** Конвертирует слово, сохраняя регистр; направление — по составу букв. */
export function convertWord(word: string): FlipResult {
  let cyr = 0;
  let lat = 0;
  for (const ch of word) {
    if (CYRILLIC.test(ch)) cyr++;
    else if (LATIN.test(ch)) lat++;
  }
  const toLatin = cyr > 0 && cyr >= lat;
  const map = toLatin ? RU_TO_KEY : KEY_TO_RU;

  let out = "";
  for (const ch of word) {
    const lower = ch.toLowerCase();
    const mapped = map[lower];
    if (!mapped) {
      out += ch;
      continue;
    }
    out += ch === lower ? mapped : mapped.toUpperCase();
  }
  return { result: out, direction: toLatin ? "ru→en" : "en→ru" };
}

export interface FlipAtResult extends FlipResult {
  text: string;
  caret: number;
  from: string;
}

/** Переворачивает последнее слово перед курсором в тексте. */
export function flipWordAt(text: string, caret: number): FlipAtResult | null {
  const before = text.slice(0, caret);
  const match = before.match(/\S+$/);
  if (!match) return null;
  const from = match[0];
  const { result, direction } = convertWord(from);
  if (result === from) return null;
  const start = before.length - from.length;
  return {
    text: text.slice(0, start) + result + text.slice(caret),
    caret: start + result.length,
    from,
    result,
    direction,
  };
}

export interface KeyDef {
  ru: string;
  en: string;
}

export const KEY_ROWS: KeyDef[][] = [
  [
    { ru: "ё", en: "`" }, { ru: "1", en: "1" }, { ru: "2", en: "2" }, { ru: "3", en: "3" },
    { ru: "4", en: "4" }, { ru: "5", en: "5" }, { ru: "6", en: "6" }, { ru: "7", en: "7" },
    { ru: "8", en: "8" }, { ru: "9", en: "9" }, { ru: "0", en: "0" }, { ru: "-", en: "-" }, { ru: "=", en: "=" },
  ],
  [
    { ru: "й", en: "q" }, { ru: "ц", en: "w" }, { ru: "у", en: "e" }, { ru: "к", en: "r" },
    { ru: "е", en: "t" }, { ru: "н", en: "y" }, { ru: "г", en: "u" }, { ru: "ш", en: "i" },
    { ru: "щ", en: "o" }, { ru: "з", en: "p" }, { ru: "х", en: "[" }, { ru: "ъ", en: "]" },
  ],
  [
    { ru: "ф", en: "a" }, { ru: "ы", en: "s" }, { ru: "в", en: "d" }, { ru: "а", en: "f" },
    { ru: "п", en: "g" }, { ru: "р", en: "h" }, { ru: "о", en: "j" }, { ru: "л", en: "k" },
    { ru: "д", en: "l" }, { ru: "ж", en: ";" }, { ru: "э", en: "'" },
  ],
  [
    { ru: "я", en: "z" }, { ru: "ч", en: "x" }, { ru: "с", en: "c" }, { ru: "м", en: "v" },
    { ru: "и", en: "b" }, { ru: "т", en: "n" }, { ru: "ь", en: "m" }, { ru: "б", en: "," },
    { ru: "ю", en: "." },
  ],
];

export const EXAMPLES: Array<[string, string]> = [
  ["ghbdtn", "привет"],
  ["crthtn", "секрет"],
  ["rfr", "как"],
  ["ltkf", "дела"],
  ["qwerty", "йцукен"],
  ["plhfdcndeq", "здравствуй"],
  ["heccrfz", "русская"],
  ["cnhfyysq", "странный"],
  ["vbh", "мил"],
];

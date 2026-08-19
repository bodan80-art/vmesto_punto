import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

declare global {
  interface Window {
    __LF_JS_RAN?: boolean;
    __LF_JS_DRAWN?: boolean;
    __LF_BOOT?: { stage: (text: string) => void; fail: (title: string, detail: string) => void };
  }
}

const w = window as Window;
w.__LF_JS_RAN = true;
w.__LF_BOOT?.stage("этап 2/3: скрипт запущен, отрисовка…");

const rootEl = document.getElementById("root");
const bootEl = document.getElementById("boot");

function removeBoot() {
  if (bootEl && bootEl.parentNode) bootEl.parentNode.removeChild(bootEl);
}

if (!rootEl) {
  w.__LF_BOOT?.fail(
    "В разметке нет контейнера #root",
    "HTML-шаблон повреждён: элемент <code>#root</code> не найден. Обновите страницу."
  );
} else {
  try {
    const root = ReactDOM.createRoot(rootEl);
    root.render(<App />);
    // двойной rAF: убираем заглушку только когда кадр с приложением реально нарисован
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        w.__LF_JS_DRAWN = true;
        w.__LF_BOOT?.stage("этап 3/3: готово");
        removeBoot();
      })
    );
  } catch (err) {
    console.error(err);
    w.__LF_BOOT?.fail(
      "React не смог отрисовать приложение",
      "<code>" + String(err) + "</code><br>Попробуйте обновить страницу."
    );
  }
}

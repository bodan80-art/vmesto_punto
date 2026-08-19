import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

const rootEl = document.getElementById("root");

if (!rootEl) {
  document.body.innerHTML =
    '<div style="color:#e9f1ea;font-family:sans-serif;padding:40px;">Ошибка: в index.html нет элемента #root.</div>';
} else {
  try {
    // маркер для диагностики в index.html: бандл выполнен, React вызван
    (window as unknown as { __LF_JS_RAN: boolean }).__LF_JS_RAN = true;
    // createRoot().render() полностью заменяет заглушку #boot внутри #root
    ReactDOM.createRoot(rootEl).render(<App />);
  } catch (err) {
    rootEl.innerHTML =
      '<div style="color:#e9f1ea;font-family:sans-serif;padding:40px;max-width:640px;margin:0 auto;">' +
      '<h2 style="margin:0 0 10px;">React не смог отрисовать приложение</h2>' +
      "<p style=\"font-family:monospace;font-size:13px;color:#ffb454;\">" +
      String(err) +
      "</p></div>";
    console.error(err);
  }
}

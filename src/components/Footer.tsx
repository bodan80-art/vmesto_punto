export default function Footer() {
  return (
    <footer className="border-t border-ink-700 bg-ink-950/60">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-end gap-8">
          <div>
            <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-mist-100">
              Layout<span className="text-brass-400">⇄</span>Flip
            </p>
            <p className="mt-3 max-w-md text-sm text-mist-400 leading-relaxed">
              Работает полностью офлайн: текст не покидает клавиатуру, ничего никуда не отправляется.
              Одна таблица из 33 пар букв и немного CGEvent.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 md:ml-auto text-sm text-mist-300">
            <a href="#demo" className="hover:text-brass-300 transition-colors">Демо</a>
            <a href="#how" className="hover:text-brass-300 transition-colors">Как работает</a>
            <a href="#code" className="hover:text-brass-300 transition-colors">Исходник</a>
            <a href="#install" className="hover:text-brass-300 transition-colors">Установка</a>
            <a href="#report" className="hover:text-brass-300 transition-colors">Отчёт</a>
          </nav>
        </div>
        <div className="mt-10 pt-6 border-t border-ink-800 flex flex-wrap items-center gap-x-6 gap-y-3 text-[12px] font-mono text-mist-500">
          <span>LayoutFlip v1.0.2</span>
          <span>macOS 13+ · Apple Silicon / Intel</span>
          <span className="inline-flex items-center gap-1.5">
            хоткей <kbd className="kbd">⌘</kbd><kbd className="kbd">⌥</kbd>
          </span>
          <span className="md:ml-auto">собрано из одного main.swift</span>
        </div>
      </div>
    </footer>
  );
}

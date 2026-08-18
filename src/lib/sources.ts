// Исходники нативного macOS-приложения LayoutFlip (Swift 5.9+, macOS 13+).

export const SWIFT_SOURCE = `//  LayoutFlip — невидимый резидент macOS.
//  По нажатию ⌘⌥ последнее набранное слово конвертируется
//  в противоположную раскладку (ЙЦУКЕН ↔ QWERTY).
//
//  Ни Dock-иконки, ни окон — только пункт в меню-баре.
//  Сборка: см. build.sh. macOS 13+, Apple Silicon / Intel.

import AppKit
import ServiceManagement

// MARK: - Таблица раскладки

enum Layout {
    static let pairs: [(en: String, ru: String)] = [
        ("q","й"), ("w","ц"), ("e","у"), ("r","к"), ("t","е"), ("y","н"),
        ("u","г"), ("i","ш"), ("o","щ"), ("p","з"), ("[","х"), ("]","ъ"),
        ("a","ф"), ("s","ы"), ("d","в"), ("f","а"), ("g","п"), ("h","р"),
        ("j","о"), ("k","л"), ("l","д"), (";","ж"), ("'","э"),
        ("z","я"), ("x","ч"), ("c","с"), ("v","м"), ("b","и"), ("n","т"),
        ("m","ь"), (",","б"), (".","ю"), ("\`","ё"),
    ]

    static let enToRu: [Character: Character] =
        Dictionary(uniqueKeysWithValues: pairs.map { (Character($0.en), Character($0.ru)) })
    static let ruToEn: [Character: Character] =
        Dictionary(uniqueKeysWithValues: pairs.map { (Character($0.ru), Character($0.en)) })

    static func isCyrillic(_ s: String) -> Bool {
        s.unicodeScalars.contains { $0.value >= 0x0400 && $0.value <= 0x04FF }
    }

    /// Конвертирует слово, сохраняя регистр букв.
    static func flip(_ word: String) -> String {
        let table = isCyrillic(word) ? ruToEn : enToRu
        return String(word.map { ch in
            let key = Character(ch.lowercased())
            guard let mapped = table[key] else { return ch }
            return ch.isLowercase ? mapped : Character(mapped.uppercased())
        })
    }
}

// MARK: - Делегат приложения

final class AppDelegate: NSObject, NSApplicationDelegate {

    private var statusItem: NSStatusItem!
    private var paused = false
    private var previousFlags: NSEvent.ModifierFlags = []

    // Виртуальные коды клавиш
    private let kVK_ANSI_C: CGKeyCode = 8
    private let kVK_ANSI_V: CGKeyCode = 9
    private let kVK_LeftArrow: CGKeyCode = 123

    func applicationDidFinishLaunching(_ notification: Notification) {
        setupStatusItem()
        observeHotKey()
        enableAutoStart()
    }

    // MARK: Меню-бар — единственный видимый след утилиты

    private func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let button = statusItem.button {
            button.title = "⇄"
            button.toolTip = "LayoutFlip — ⌘⌥ перевернёт последнее слово"
        }
        let menu = NSMenu()
        menu.addItem(withTitle: "Пауза", action: #selector(togglePause), keyEquivalent: "")
        menu.addItem(.separator())
        menu.addItem(withTitle: "Выйти", action: #selector(NSApp.terminate(_:)), keyEquivalent: "q")
        statusItem.menu = menu
    }

    @objc private func togglePause() {
        paused.toggle()
        statusItem.button?.title = paused ? "⏸" : "⇄"
    }

    // MARK: Глобальный хоткей ⌘⌥

    private func observeHotKey() {
        NSEvent.addGlobalMonitorForEvents(matching: .flagsChanged) { [weak self] event in
            guard let self else { return }
            let mask: NSEvent.ModifierFlags = [.command, .option, .shift, .control]
            let current = event.modifierFlags.intersection(mask)
            defer { self.previousFlags = current }
            // Срабатываем ровно в момент, когда зажаты только ⌘ и ⌥
            guard !self.paused,
                  current == [.command, .option],
                  current != self.previousFlags else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { self.flipLastWord() }
        }
    }

    // MARK: Конвертация последнего слова

    private func flipLastWord() {
        guard accessibilityGranted() else { return }
        let pasteboard = NSPasteboard.general
        let savedString = pasteboard.string(forType: .string)

        // 1. Выделяем слово назад: ⇧⌥←
        press(key: kVK_LeftArrow, flags: [.maskShift, .maskAlternate])

        // 2. Копируем выделенное: ⌘C
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) {
            self.press(key: self.kVK_ANSI_C, flags: [.maskCommand])
        }

        // 3. Конвертируем и вставляем обратно: ⌘V
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
            guard let original = pasteboard.string(forType: .string) else { return }
            let word = String(original.split(whereSeparator: { $0.isWhitespace || $0.isNewline }).last ?? "")
            let flipped = Layout.flip(word)

            if flipped != word, !flipped.isEmpty {
                pasteboard.clearContents()
                pasteboard.setString(flipped, forType: .string)
                self.press(key: self.kVK_ANSI_V, flags: [.maskCommand])
            } else {
                self.press(key: self.kVK_LeftArrow) // снимаем выделение
            }

            // 4. Возвращаем буфер обмена прежнему владельцу
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
                pasteboard.clearContents()
                if let savedString {
                    pasteboard.setString(savedString, forType: .string)
                }
            }
        }
    }

    // MARK: Синтез нажатий клавиш

    private func press(key: CGKeyCode, flags: CGEventFlags = []) {
        let source = CGEventSource(stateID: .hidSystemState)
        guard let down = CGEvent(keyboardEventSource: source, virtualKey: key, keyDown: true),
              let up = CGEvent(keyboardEventSource: source, virtualKey: key, keyDown: false)
        else { return }
        down.flags = flags
        down.post(tap: .cghidEventTap)
        up.post(tap: .cghidEventTap)
    }

    // MARK: Разрешения и автозапуск

    private func accessibilityGranted() -> Bool {
        let options = [kAXTrustedCheckOptionPrompt.takeRetainedValue() as String: true] as CFDictionary
        return AXIsProcessTrustedWithOptions(options)
    }

    private func enableAutoStart() {
        let service = SMAppService.mainApp
        if service.status != .enabled { try? service.register() }
    }
}

// MARK: - Точка входа

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory) // без Dock-иконки и окон — приложение невидимо
app.run()
`;

export const PLIST_SOURCE = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key>
    <string>LayoutFlip</string>
    <key>CFBundleDisplayName</key>
    <string>LayoutFlip</string>
    <key>CFBundleIdentifier</key>
    <string>local.layoutflip</string>
    <key>CFBundleExecutable</key>
    <string>LayoutFlip</string>
    <key>CFBundleVersion</key>
    <string>1.0.2</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.2</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>13.0</string>
    <!-- Ключ невидимости: нет иконки в Dock, нет окон -->
    <key>LSUIElement</key>
    <true/>
</dict>
</plist>
`;

export const BUILD_SOURCE = `#!/bin/bash
# Собирает LayoutFlip.app из одного main.swift.
# Нужны Command Line Tools:  xcode-select --install
set -e

APP_NAME="LayoutFlip"

echo "→ Компиляция main.swift..."
swiftc -O -o "$APP_NAME" main.swift \\
    -framework AppKit -framework ServiceManagement

echo "→ Сборка пакета .app..."
mkdir -p "$APP_NAME.app/Contents/MacOS"
mkdir -p "$APP_NAME.app/Contents/Resources"
mv "$APP_NAME" "$APP_NAME.app/Contents/MacOS/$APP_NAME"
cp Info.plist "$APP_NAME.app/Contents/Info.plist"

echo "→ Ad-hoc подпись..."
codesign --force --deep --sign - "$APP_NAME.app"

echo "✓ Готово. Запуск:  open $APP_NAME.app"
echo "  Затем разрешите доступ:"
echo "  Настройки → Конфиденциальность и безопасность → Универсальный доступ"
`;

export const INSTALL_COMMANDS: Array<{ cmd: string; note: string }> = [
  { cmd: "mkdir ~/LayoutFlip && cd ~/LayoutFlip", note: "рабочая папка — положите сюда main.swift, Info.plist и build.sh" },
  { cmd: "chmod +x build.sh && ./build.sh", note: "компиляция и сборка LayoutFlip.app" },
  { cmd: "open LayoutFlip.app", note: "первый запуск — в меню-баре появится ⇄" },
  { cmd: "osascript -e 'tell application \"System Settings\" to activate'", note: "выдайте доступ: Конфиденциальность → Универсальный доступ → LayoutFlip" },
];

export const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: "Почему нужен «Универсальный доступ»?",
    a: "Утилита синтезирует нажатия ⇧⌥←, ⌘C и ⌘V, чтобы выделить слово, прочитать его и вставить конвертированную версию. macOS разрешает это только приложениям из списка универсального доступа. Без разрешения конвертация молча не сработает — приложение само откроет нужную панель настроек.",
  },
  {
    q: "Куда девается содержимое буфера обмена?",
    a: "Никуда: перед ⌘C утилита запоминает текущую строку из NSPasteboard, а через ~150 мс после вставки возвращает её обратно. Ваш последний копирайт остаётся вашим.",
  },
  {
    q: "Можно ли поменять хоткей?",
    a: "Да. В observeHotKey() измените условие current == [.command, .option] на нужную комбинацию модификаторов, либо замените прослушивание flagsChanged на Carbon RegisterEventHotKey, если хотите вешать действие на обычную клавишу с модификаторами.",
  },
  {
    q: "Будет ли работать в полях пароля и в терминале?",
    a: "В защищённых полях (пароли, 1Password) macOS блокирует синтез клавиш — это правильное поведение. В терминале выделение ⇧⌥← зависит от настроек конкретного терминала; в iTerm2 и Terminal.app работает выделение по словам через ⌥←.",
  },
];

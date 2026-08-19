// Исходники нативного macOS-приложения LayoutFlip v1.1 (Swift 5.9+, macOS 13+).
// v1.1: ярлык в Launchpad, окно настроек с записью хоткея (сочетание или одна
// клавиша), звуковой щелчок, эффект «быстро стёр — напечатал», юнит-тесты.

export const LAYOUT_SWIFT = `//  Layout.swift — чистое ядро конвертации ЙЦУКЕН ↔ QWERTY.
//  Никакого UI и системных вызовов: только таблица и функция.
//  Именно поэтому ядро покрыто юнит-тестами (см. Tests.swift).

import Foundation

enum Layout {
    /// 33 пары клавиш физической раскладки.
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

    /// Слово считается «русским», если в нём есть хотя бы одна кириллица.
    static func isCyrillic(_ s: String) -> Bool {
        s.unicodeScalars.contains { $0.value >= 0x0400 && $0.value <= 0x04FF }
    }

    static func hasConvertible(_ s: String) -> Bool {
        s.contains { enToRu[$0] != nil || ruToEn[$0] != nil }
    }

    /// Конвертирует слово в противоположную раскладку, сохраняя регистр.
    static func flip(_ word: String) -> String {
        let table = isCyrillic(word) ? ruToEn : enToRu
        return String(word.map { ch in
            let key = Character(ch.lowercased())
            guard let mapped = table[key] else { return ch }
            return ch.isLowercase ? mapped : Character(mapped.uppercased())
        })
    }
}
`;

export const SWIFT_SOURCE = `//  LayoutFlip v1.1 — невидимый резидент macOS.
//  ⌘⌥ (или любое сочетание/клавиша из настроек) переворачивает
//  последнее набранное слово в противоположную раскладку.
//
//  Новое в 1.1:
//  • ярлык в Launchpad (иконка AppIcon, без LSUIElement);
//  • окно настроек: запись хоткея — сочетание ИЛИ одна клавиша;
//  • тихий щелчок при конвертации (NSSound "Tink");
//  • эффект «быстро стёр — напечатал» (посимвольный ввод через CGEvent);
//  • автозагрузка (SMAppService) и переключатель иконки в Dock;
//  • после конвертации раскладка ввода переключается на целевую (TIS API),
//    чтобы дальнейший набор шёл уже в новой раскладке.

import AppKit
import ServiceManagement
import Carbon.HIToolbox

// MARK: - Настройки

final class Settings {
    static let shared = Settings()
    private let d = UserDefaults.standard

    var soundEnabled: Bool {
        get { d.object(forKey: "sound") as? Bool ?? true }
        set { d.set(newValue, forKey: "sound") }
    }
    /// Эффект «стереть и напечатать заново». Выключено — мгновенная вставка.
    var retypeEffect: Bool {
        get { d.object(forKey: "retype") as? Bool ?? true }
        set { d.set(newValue, forKey: "retype") }
    }
    var showDockIcon: Bool {
        get { d.bool(forKey: "dockIcon") }
        set { d.set(newValue, forKey: "dockIcon") }
    }
    /// После конвертации переключать раскладку ввода на целевую.
    var autoSwitchLayout: Bool {
        get { d.object(forKey: "autoSwitch") as? Bool ?? true }
        set { d.set(newValue, forKey: "autoSwitch") }
    }
    /// keyCode горячей клавиши; -1 = «только модификаторы» (по умолчанию ⌘⌥).
    var hotKeyCode: Int {
        get { d.object(forKey: "hkCode") as? Int ?? -1 }
        set { d.set(newValue, forKey: "hkCode") }
    }
    var hotKeyFlags: NSEvent.ModifierFlags {
        get { NSEvent.ModifierFlags(rawValue: UInt(d.integer(forKey: "hkFlags")) ) }
        set { d.set(Int(newValue.rawValue), forKey: "hkFlags") }
    }

    func resetHotKey() {
        hotKeyCode = -1
        hotKeyFlags = [.command, .option]
    }

    func carbonModifiers() -> UInt32 {
        var m: UInt32 = 0
        if hotKeyFlags.contains(.command) { m |= UInt32(cmdKey) }
        if hotKeyFlags.contains(.option)  { m |= UInt32(optionKey) }
        if hotKeyFlags.contains(.shift)   { m |= UInt32(shiftKey) }
        if hotKeyFlags.contains(.control) { m |= UInt32(controlKey) }
        return m
    }

    func applyAutoStart(_ on: Bool) {
        let service = SMAppService.mainApp
        if on { if service.status != .enabled { try? service.register() } }
        else  { if service.status == .enabled { try? service.unregister() } }
    }
}

// MARK: - Менеджер глобального хоткея

final class HotkeyManager {
    var onTrigger: () -> Void = {}

    private var carbonRef: EventHotKeyRef?
    private var handlerRef: EventHandlerRef?
    private var flagsMonitor: Any?
    private var previousFlags: NSEvent.ModifierFlags = []
    private let hotKeyID = EventHotKeyID(signature: OSType(0x4C464C50), id: 1) // "LFLP"

    /// Перезапускает перехват по текущим настройкам.
    func activate() {
        deactivate()
        if Settings.shared.hotKeyCode < 0 {
            startModifiersMonitor()          // режим «только ⌘⌥»
        } else {
            installCarbonHandler()           // режим «клавиша / сочетание»
            registerCarbonKey()
        }
    }

    func deactivate() {
        if let carbonRef { UnregisterEventHotKey(carbonRef); self.carbonRef = nil }
        if let flagsMonitor { NSEvent.removeMonitor(flagsMonitor); self.flagsMonitor = nil }
    }

    private func registerCarbonKey() {
        var ref: EventHotKeyRef?
        RegisterEventHotKey(
            UInt32(Settings.shared.hotKeyCode),
            Settings.shared.carbonModifiers(),
            hotKeyID,
            GetApplicationEventTarget(),
            0, &ref
        )
        carbonRef = ref
    }

    private func installCarbonHandler() {
        guard handlerRef == nil else { return }
        var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard),
                                 eventKind: UInt32(kEventHotKeyPressed))
        let selfPtr = Unmanaged.passUnretained(self).toOpaque()
        InstallEventHandler(GetApplicationEventTarget(), { _, _, ctx -> OSStatus in
            guard let ctx else { return OSStatus(eventNotHandledErr) }
            let me = Unmanaged<HotkeyManager>.fromOpaque(ctx).takeUnretainedValue()
            DispatchQueue.main.async { me.onTrigger() }
            return noErr
        }, 1, &spec, selfPtr, &handlerRef)
    }

    /// Режим по умолчанию: срабатывает, когда зажаты ровно модификаторы из настроек.
    private func startModifiersMonitor() {
        let target = Settings.shared.hotKeyFlags.isEmpty ? NSEvent.ModifierFlags([.command, .option])
                                                         : Settings.shared.hotKeyFlags
        flagsMonitor = NSEvent.addGlobalMonitorForEvents(matching: .flagsChanged) { [weak self] event in
            guard let self else { return }
            let mask: NSEvent.ModifierFlags = [.command, .option, .shift, .control]
            let current = event.modifierFlags.intersection(mask)
            defer { self.previousFlags = current }
            guard current == target, current != self.previousFlags else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { self.onTrigger() }
        }
    }
}

// MARK: - Конвертер (выделение → чтение → печать)

final class Flipper {
    private let kVK_ANSI_C: CGKeyCode = 8
    private let kVK_ANSI_V: CGKeyCode = 9
    private let kVK_Delete: CGKeyCode = 51       // ⌫
    private let kVK_LeftArrow: CGKeyCode = 123

    func perform() {
        guard accessibilityGranted() else { return }
        let pasteboard = NSPasteboard.general
        let savedString = pasteboard.string(forType: .string)

        press(key: kVK_LeftArrow, flags: [.maskShift, .maskAlternate])   // ⇧⌥← — выделить слово

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) {
            self.press(key: self.kVK_ANSI_C, flags: [.maskCommand])      // ⌘C
        }

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
            guard let original = pasteboard.string(forType: .string) else { return }
            let word = String(original.split(whereSeparator: { $0.isWhitespace || $0.isNewline }).last ?? "")
            let flipped = Layout.flip(word)

            if flipped == word || !Layout.hasConvertible(word) {
                self.press(key: self.kVK_LeftArrow)                      // снять выделение
                self.restoreClipboard(savedString)
                return
            }

            if Settings.shared.retypeEffect {
                self.press(key: self.kVK_Delete, flags: [.maskAlternate]) // ⌥⌫ — стереть слово
                self.retype(flipped)                                      // быстро напечатать новое
            } else {
                pasteboard.clearContents()
                pasteboard.setString(flipped, forType: .string)
                self.press(key: self.kVK_ANSI_V, flags: [.maskCommand])   // ⌘V
            }

            if Settings.shared.soundEnabled {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) {
                    NSSound(named: "Tink")?.play()                        // тихий щелчок
                }
            }

            // раскладка ввода → целевая: слово было кириллицей ⇒ дальше печатаем на English, и наоборот
            if Settings.shared.autoSwitchLayout {
                InputSources.select(cyrillic: !Layout.isCyrillic(word))
            }
            self.restoreClipboard(savedString)
        }
    }

    /// «Квик-квик»: посимвольный ввод конвертированного слова (~14 мс на символ).
    private func retype(_ text: String) {
        for (i, ch) in text.enumerated() {
            DispatchQueue.main.asyncAfter(deadline: .now() + Double(i) * 0.014) {
                self.pressUnicode(String(ch))
            }
        }
    }

    private func pressUnicode(_ s: String) {
        let source = CGEventSource(stateID: .hidSystemState)
        guard let down = CGEvent(keyboardEventSource: source, virtualKey: 0, keyDown: true),
              let up = CGEvent(keyboardEventSource: source, virtualKey: 0, keyDown: false) else { return }
        let utf16 = Array(s.utf16)
        CGEventKeyboardSetUnicodeString(down, utf16.count, utf16)
        CGEventKeyboardSetUnicodeString(up, utf16.count, utf16)
        down.post(tap: .cghidEventTap)
        up.post(tap: .cghidEventTap)
    }

    private func press(key: CGKeyCode, flags: CGEventFlags = []) {
        let source = CGEventSource(stateID: .hidSystemState)
        guard let down = CGEvent(keyboardEventSource: source, virtualKey: key, keyDown: true),
              let up = CGEvent(keyboardEventSource: source, virtualKey: key, keyDown: false) else { return }
        down.flags = flags
        down.post(tap: .cghidEventTap)
        up.post(tap: .cghidEventTap)
    }

    private func restoreClipboard(_ saved: String?) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            let pasteboard = NSPasteboard.general
            pasteboard.clearContents()
            if let saved { pasteboard.setString(saved, forType: .string) }
        }
    }

    private func accessibilityGranted() -> Bool {
        let options = [kAXTrustedCheckOptionPrompt.takeRetainedValue() as String: true] as CFDictionary
        return AXIsProcessTrustedWithOptions(options)
    }
}

// MARK: - Переключение раскладки ввода

/// Активирует системный источник ввода (как ⌃Space, но программно),
/// чтобы дальнейший набор шёл в раскладке, соответствующей конвертации.
enum InputSources {

    static func select(cyrillic: Bool) {
        let sources = TISCreateInputSourceList(nil, false).takeRetainedValue() as? [TISInputSource] ?? []

        func property(_ s: TISInputSource, _ key: CFString) -> String {
            guard let raw = TISGetInputSourceProperty(s, key) else { return "" }
            return Unmanaged<CFString>.fromOpaque(raw).takeUnretainedValue() as String
        }
        func isSelectable(_ s: TISInputSource) -> Bool {
            guard let raw = TISGetInputSourceProperty(s, kTISPropertyInputSourceIsSelectCapable) else { return false }
            return Unmanaged<CFBoolean>.fromOpaque(raw).takeUnretainedValue() == kCFBooleanTrue
        }

        let target = sources.first { s in
            guard isSelectable(s) else { return false }
            let id = property(s, kTISPropertyInputSourceID).lowercased()
            let name = property(s, kTISPropertyLocalizedName).lowercased()
            if cyrillic {
                return id.contains("russian") || name.contains("русская")
            } else {
                return id == "com.apple.keylayout.abc"
                    || id == "com.apple.keylayout.us"
                    || name == "английская"
            }
        }
        if let target { TISSelectInputSource(target) }
    }
}

// MARK: - Окно настроек

final class PreferencesWindow: NSPanel {
    var onHotKeyChanged: () -> Void = {}

    private var capturing = false
    private var captureMonitor: Any?
    private let hotKeyLabel = NSTextField(labelWithString: "")

    init() {
        super.init(contentRect: NSRect(x: 0, y: 0, width: 430, height: 340),
                   styleMask: [.titled, .closable], backing: .buffered, defer: false)
        title = "LayoutFlip — настройки"
        isFloatingPanel = true
        buildUI()
        refreshLabel()
    }

    private func buildUI() {
        let stack = NSStackView()
        stack.orientation = .vertical
        stack.alignment = .leading
        stack.spacing = 16
        stack.translatesAutoresizingMaskIntoConstraints = false

        // 1. Запись хоткея
        stack.addArrangedSubview(NSTextField(labelWithString: "Горячая клавиша (сочетание или одна клавиша):"))
        let row = NSStackView(viewsIn: [hotKeyLabel, makeButton("Записать…", action: #selector(startCapture)),
                                        makeButton("⌘⌥ по умолчанию", action: #selector(resetHotKey))])
        row.spacing = 8
        stack.addArrangedSubview(row)

        // 2. Переключатели
        stack.addArrangedSubview(makeSwitch("Звуковой щелчок при конвертации",
                                            key: "sound", initial: Settings.shared.soundEnabled))
        stack.addArrangedSubview(makeSwitch("Эффект «стереть и напечатать заново»",
                                            key: "retype", initial: Settings.shared.retypeEffect))
        stack.addArrangedSubview(makeSwitch("Переключать раскладку ввода после конвертации",
                                            key: "autoSwitch", initial: Settings.shared.autoSwitchLayout))
        stack.addArrangedSubview(makeSwitch("Иконка в Dock (иначе только строка меню)",
                                            key: "dockIcon", initial: Settings.shared.showDockIcon))

        contentView = stack
        NSLayoutConstraint.activate([
            stack.leadingAnchor.constraint(equalTo: contentView!.leadingAnchor, constant: 24),
            stack.trailingAnchor.constraint(lessThanOrEqualTo: contentView!.trailingAnchor, constant: -24),
            stack.topAnchor.constraint(equalTo: contentView!.topAnchor, constant: 24),
        ])
    }

    private func makeSwitch(_ title: String, key: String, initial: Bool) -> NSButton {
        let button = NSButton(checkboxWithTitle: title, target: self, action: #selector(switchChanged(_:)))
        button.identifier = NSUserInterfaceItemIdentifier(key)
        button.state = initial ? .on : .off
        return button
    }

    private func makeButton(_ title: String, action: Selector) -> NSButton {
        let b = NSButton(title: title, target: self, action: action)
        b.bezelStyle = .rounded
        return b
    }

    @objc private func switchChanged(_ sender: NSButton) {
        let on = sender.state == .on
        switch sender.identifier?.rawValue {
        case "sound":      Settings.shared.soundEnabled = on
        case "retype":     Settings.shared.retypeEffect = on
        case "autoSwitch": Settings.shared.autoSwitchLayout = on
        case "dockIcon":
            Settings.shared.showDockIcon = on
            NSApp.setActivationPolicy(on ? .regular : .accessory)
        default: break
        }
    }

    // Запись хоткея: ловим следующее нажатие клавиши.
    @objc private func startCapture() {
        capturing = true
        hotKeyLabel.stringValue = "нажмите клавишу или сочетание…"
        captureMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self, self.capturing else { return event }
            self.capturing = false
            if let m = self.captureMonitor { NSEvent.removeMonitor(m) }
            let flags = event.modifierFlags.intersection([.command, .option, .shift, .control])
            Settings.shared.hotKeyCode = Int(event.keyCode)
            Settings.shared.hotKeyFlags = flags
            self.refreshLabel()
            self.onHotKeyChanged()
            return nil // съедаем событие
        }
    }

    @objc private func resetHotKey() {
        Settings.shared.resetHotKey()
        refreshLabel()
        onHotKeyChanged()
    }

    private func refreshLabel() {
        let s = Settings.shared
        if s.hotKeyCode < 0 {
            hotKeyLabel.stringValue = "⌘⌥ (только модификаторы)"
        } else {
            var name = ""
            if s.hotKeyFlags.contains(.control) { name += "⌃" }
            if s.hotKeyFlags.contains(.option)  { name += "⌥" }
            if s.hotKeyFlags.contains(.shift)   { name += "⇧" }
            if s.hotKeyFlags.contains(.command) { name += "⌘" }
            name += "код клавиши \\(s.hotKeyCode)"
            hotKeyLabel.stringValue = name
        }
    }
}

// MARK: - Делегат приложения

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var statusItem: NSStatusItem!
    private var paused = false
    private let hotKey = HotkeyManager()
    private let flipper = Flipper()
    private lazy var preferences = PreferencesWindow()

    func applicationDidFinishLaunching(_ notification: Notification) {
        // Иконка в Dock только если включена в настройках;
        // в Launchpad ярлык есть всегда (нет LSUIElement в Info.plist).
        NSApp.setActivationPolicy(Settings.shared.showDockIcon ? .regular : .accessory)

        setupStatusItem()
        preferences.onHotKeyChanged = { [weak self] in self?.hotKey.activate() }
        hotKey.onTrigger = { [weak self] in
            guard let self, !self.paused else { return }
            self.flipper.perform()
        }
        hotKey.activate()
        Settings.shared.applyAutoStart(true) // автозагрузка при входе в систему
    }

    private func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "⇄"
        statusItem.button?.toolTip = "LayoutFlip — горячая клавиша переворачивает последнее слово"

        let menu = NSMenu()
        menu.addItem(withTitle: "Настройки…", action: #selector(openPreferences), keyEquivalent: ",")
        menu.addItem(withTitle: "Пауза", action: #selector(togglePause), keyEquivalent: "")
        menu.addItem(.separator())
        menu.addItem(withTitle: "Выйти", action: #selector(NSApp.terminate(_:)), keyEquivalent: "q")
        statusItem.menu = menu
    }

    @objc private func openPreferences() {
        NSApp.activate(ignoringOtherApps: true)
        preferences.makeKeyAndOrderFront(nil)
    }

    @objc private func togglePause() {
        paused.toggle()
        statusItem.button?.title = paused ? "⏸" : "⇄"
    }
}

// MARK: - Точка входа

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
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
    <string>1.1.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.1.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>13.0</string>
    <!-- Иконка приложения: видна в Launchpad после установки в /Applications.
         LSUIElement НЕ ставим — иначе Launchpad ярлык не покажет.
         Невидимость в Dock обеспечивает setActivationPolicy(.accessory). -->
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
</dict>
</plist>
`;

export const BUILD_SOURCE = `#!/bin/bash
# Собирает LayoutFlip.app (v1.1) и прогоняет юнит-тесты ядра.
# Нужны Command Line Tools:  xcode-select --install
set -e

APP_NAME="LayoutFlip"

echo "→ Юнит-тесты чистого ядра (Layout.swift)..."
swiftc -o run_tests Tests.swift Layout.swift
./run_tests
rm -f run_tests

echo "→ Компиляция приложения..."
swiftc -O -o "$APP_NAME" main.swift Layout.swift \\
    -framework AppKit -framework ServiceManagement -framework Carbon

echo "→ Иконка AppIcon.icns (нужен файл icon_1024.png)..."
mkdir -p AppIcon.iconset
for s in 16 32 64 128 256 512; do
    sips -z $s $s icon_1024.png --out "AppIcon.iconset/icon_$s""x$s.png" > /dev/null
    d=$((s * 2))
    if [ $d -le 1024 ]; then
        sips -z $d $d icon_1024.png --out "AppIcon.iconset/icon_$s""x$s@2x.png" > /dev/null
    fi
done
iconutil -c icns AppIcon.iconset -o AppIcon.icns
rm -rf AppIcon.iconset

echo "→ Сборка пакета .app..."
mkdir -p "$APP_NAME.app/Contents/MacOS" "$APP_NAME.app/Contents/Resources"
mv "$APP_NAME" "$APP_NAME.app/Contents/MacOS/$APP_NAME"
cp Info.plist "$APP_NAME.app/Contents/Info.plist"
cp AppIcon.icns "$APP_NAME.app/Contents/Resources/AppIcon.icns"

echo "→ Ad-hoc подпись..."
codesign --force --deep --sign - "$APP_NAME.app"

echo "✓ Готово."
echo "  Запуск:            open $APP_NAME.app"
echo "  Ярлык в Launchpad: cp -R $APP_NAME.app /Applications/"
echo "  Затем: Настройки → Конфиденциальность → Универсальный доступ → LayoutFlip"
`;

export const TESTS_SOURCE = `//  Tests.swift — автономные юнит-тесты ядра конвертации.
//  Без XCTest, запускаются одной командой:
//
//      swiftc -o run_tests Tests.swift Layout.swift && ./run_tests
//
//  (build.sh делает это автоматически перед сборкой приложения.)

import Foundation

var passed = 0
var failed = 0

func check(_ name: String, _ got: String, _ want: String) {
    if got == want {
        passed += 1
        print("  ✓ \\(name)")
    } else {
        failed += 1
        print("  ✗ \\(name): получено «\\(got)», ожидалось «\\(want)»")
    }
}

print("LayoutFlip — юнит-тесты ядра")

check("ru→en базовое",        Layout.flip("привет"),   "ghbdtn")
check("en→ru базовое",        Layout.flip("ghbdtn"),   "привет")
check("заглавная в начале",   Layout.flip("Привет"),   "Ghbdtn")
check("ВЕРХНИЙ РЕГИСТР",      Layout.flip("ПРИВЕТ"),   "GHBDTN")
check("латинский ВЕРХНИЙ",    Layout.flip("GHBDTN"),   "ПРИВЕТ")
check("пустая строка",        Layout.flip(""),         "")
check("только цифры",         Layout.flip("2024"),     "2024")
check("знаки не трогаем",     Layout.flip("!!!"),      "!!!")
check("буква ё",              Layout.flip("ёж"),       "\`j")
check("обратный апостроф",    Layout.flip("\`"),       "ё")
check("смешанные знаки",      Layout.flip("mail.ru"),  "ьфшд.ки")

// Свойство симметрии: двойная конвертация возвращает исходное слово.
for pair in Layout.pairs {
    let ru = Layout.flip(pair.en)
    let back = Layout.flip(ru)
    check("симметрия \\(pair.en) → \\(ru) → \\(back)", back, pair.en)
}

print("\\nИтого: \\(passed) пройдено, \\(failed) провалено")
exit(failed == 0 ? 0 : 1)
`;

export const INSTALL_COMMANDS: Array<{ cmd: string; note: string }> = [
  { cmd: "mkdir ~/LayoutFlip && cd ~/LayoutFlip", note: "рабочая папка — положите сюда 5 файлов исходника и icon_1024.png" },
  { cmd: "chmod +x build.sh && ./build.sh", note: "сначала прогоняются юнит-тесты ядра, затем сборка и подпись LayoutFlip.app" },
  { cmd: "cp -R LayoutFlip.app /Applications/", note: "установка в /Applications — после этого ярлык появится в Launchpad" },
  { cmd: "open /Applications/LayoutFlip.app", note: "первый запуск: в строке меню ⇄, в Dock пусто, автозагрузка уже включена" },
  { cmd: "osascript -e 'tell application \"System Settings\" to activate'", note: "выдайте доступ: Конфиденциальность → Универсальный доступ → LayoutFlip" },
];

export const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: "Почему нужен «Универсальный доступ»?",
    a: "Утилита синтезирует нажатия ⇧⌥←, ⌘C, ⌥⌫ и посимвольный ввод, чтобы выделить слово, прочитать его и напечатать конвертированную версию. macOS разрешает это только приложениям из списка универсального доступа. Без разрешения конвертация молча не сработает — приложение само откроет нужную панель настроек.",
  },
  {
    q: "Куда девается содержимое буфера обмена?",
    a: "Никуда: перед ⌘C утилита запоминает текущую строку из NSPasteboard, а через ~400 мс возвращает её обратно. Ваш последний копирайт остаётся вашим. В режиме «перепечатывания» буфер вообще не перезаписывается словом — только читается.",
  },
  {
    q: "Как поменять хоткей на одну клавишу или другое сочетание?",
    a: "Меню-бар → ⇄ → Настройки… → «Записать…» → нажмите любую клавишу с модификаторами или без. Утилита зарегистрирует её через Carbon RegisterEventHotKey — работает глобально, в любом приложении. Кнопка «⌘⌥ по умолчанию» возвращает исходное поведение (срабатывание на зажатие двух модификаторов).",
  },
  {
    q: "Что за «квик-квик» при конвертации?",
    a: "Эффект из настроек: вместо мгновенной вставки утилита стирает слово (⌥⌫) и печатает новое посимвольно через CGEventKeyboardSetUnicodeString со скоростью ~70 знаков в секунду — визуально слово будто быстро перепечатали. Сопровождается тихим системным щелчком «Tink». Оба пункта отключаются в настройках.",
  },
  {
    q: "Правда ли переключится сама раскладка ввода?",
    a: "Да. После конвертации утилита находит среди включённых источников ввода Русский (для набора кириллицы) или ABC/US (для латиницы) через TISCreateInputSourceList и активирует его TISSelectInputSource — то же самое, что нажать ⌃Space, только автоматически. Дальше вы печатаете уже в новой раскладке. Поведение выключается одной галочкой в настройках; если нужной раскладки нет в системе, утилита просто ничего не трогает.",
  },
  {
    q: "Будет ли работать в полях пароля и в терминале?",
    a: "В защищённых полях (пароли, 1Password) macOS блокирует синтез клавиш — это правильное поведение. В терминале выделение ⇧⌥← зависит от настроек конкретного терминала; в iTerm2 и Terminal.app работает выделение по словам через ⌥←.",
  },
  {
    q: "Почему Windows-версия на AutoHotkey, а не «чистый» C#?",
    a: "AutoHotkey v2 — открытая (GPL) утилита, которую ставит winget одной командой; глобальные хоткеи, SendInput, работа с буфером и LoadKeyboardLayout встроены, и вся программа — один файл .ahk с настройками в .ini. Если хочется «чистый» .exe без интерпретатора — правый клик по файлу → Compile Script: штатный Ahk2Exe соберёт standalone-программу со всеми ресурсами.",
  },
  {
    q: "Windows: в окнах от имени администратора не работает. Почему?",
    a: "Это UAC: обычному процессу запрещено слать клавиши в elevated-окна. Лечится компиляцией с манифестом UIAccess=true (галочка в Ahk2Exe) — тогда исполняемый файл получает право печатать в любые окна, как это делают экранные клавиатуры. Либо запускайте саму утилиту от имени администратора.",
  },
];

// ------------------------------------------------------------------
// Версия для Windows 11 — AutoHotkey v2 (один скрипт, .ini-настройки)
// ------------------------------------------------------------------

export const AHK_SOURCE = `; LayoutFlip для Windows 11 · AutoHotkey v2
; Ctrl+Alt (или любое сочетание из настроек) переворачивает последнее
; набранное слово RU ↔ EN, печатает его «квик-квик», щёлкает и
; переключает раскладку ввода на целевую.
;
; Запуск: двойной клик по файлу. Нужен AutoHotkey v2:
;   winget install -e --id AutoHotkey.AutoHotkey
; Настройки хранятся в LayoutFlip.ini рядом со скриптом.
; Standalone .exe: правый клик → Compile Script (Ahk2Exe).

#Requires AutoHotkey v2.0
#SingleInstance Force
Persistent

global iniPath   := A_ScriptDir "\\LayoutFlip.ini"
global paused    := false
global soundOn   := IniRead(iniPath, "Settings", "Sound", 1)
global retypeOn  := IniRead(iniPath, "Settings", "Retype", 1)
global autoLay   := IniRead(iniPath, "Settings", "AutoLayout", 1)
global startupOn := IniRead(iniPath, "Settings", "Startup", 1)
global hotkeyStr := IniRead(iniPath, "Settings", "Hotkey", "^!")

; ── Таблица ЙЦУКЕН ↔ QWERTY (33 пары) ─────────────────────────────
global pairs := [["q","й"],["w","ц"],["e","у"],["r","к"],["t","е"],["y","н"],
                 ["u","г"],["i","ш"],["o","щ"],["p","з"],["[","х"],["]","ъ"],
                 ["a","ф"],["s","ы"],["d","в"],["f","а"],["g","п"],["h","р"],
                 ["j","о"],["k","л"],["l","д"],[";","ж"],["'","э"],
                 ["z","я"],["x","ч"],["c","с"],["v","м"],["b","и"],["n","т"],
                 ["m","ь"],[",","б"],[".","ю"],["\`","ё"]]

global enToRu := Map(), ruToEn := Map()
for p in pairs {
    enToRu[p[1]] := p[2]
    ruToEn[p[2]] := p[1]
}

; ── Ядро: конвертация слова с сохранением регистра ────────────────
Flip(word) {
    isRu  := RegExMatch(word, "[\\x{0400}-\\x{04FF}]")
    table := isRu ? ruToEn : enToRu
    out   := ""
    for ch in StrSplit(word) {
        low := StrLower(ch)
        if table.Has(low)
            out .= (ch != low) ? StrUpper(table[low]) : table[low]
        else
            out .= ch
    }
    return out
}

; ── Главное действие по хоткею ────────────────────────────────────
FlipWord(*) {
    global
    if paused
        return
    saved := ClipboardAll()          ; запоминаем буфер обмена
    A_Clipboard := ""
    Send "^+{Left}"                  ; выделить слово назад
    Send "^c"                        ; скопировать
    if !ClipWait(0.5) {
        A_Clipboard := saved
        return
    }
    word    := Trim(A_Clipboard)
    flipped := Flip(word)
    if (flipped = word) {
        Send "{Left}"                ; снять выделение
        A_Clipboard := saved
        return
    }
    if retypeOn {
        Send "{Backspace}"           ; стереть выделенное слово
        for ch in StrSplit(flipped) {
            SendText ch              ; посимвольно — «квик-квик»
            Sleep 15
        }
    } else {
        A_Clipboard := flipped
        Send "^v"                    ; мгновенная вставка
    }
    if autoLay
        SwitchLayout(word)           ; раскладка ввода → целевая
    if soundOn
        SoundBeep 1650, 35           ; тихий щелчок
    A_Clipboard := saved             ; возвращаем буфер владельцу
}

SwitchLayout(word) {
    wasLatin := RegExMatch(word, "[A-Za-z]")
    hkl := LoadKeyboardLayout(wasLatin ? "00000419" : "00000409", 1) ; RU : US
    PostMessage 0x0050, 0, hkl, , "A"  ; WM_INPUTLANGCHANGEREQUEST активному окну
}

; ── Трей: единственное «лицо» утилиты ─────────────────────────────
A_TrayMenu.Delete()
A_TrayMenu.Add("Пауза", TogglePause)
A_TrayMenu.Add("Настройки…", (*) => ShowSettings())
A_TrayMenu.Add()
A_TrayMenu.Add("Выход", (*) => ExitApp())
TraySetIcon("Shell32.dll", 177, true)
Hotkey hotkeyStr, FlipWord
ApplyStartup(startupOn)

TogglePause(*) {
    global paused := !paused
    try A_TrayMenu.Rename("1&", paused ? "Продолжить" : "Пауза")
    ToolTip paused ? "LayoutFlip: пауза" : "LayoutFlip: слушаю"
    SetTimer () => ToolTip(), -1200
}

; ── Окно настроек ─────────────────────────────────────────────────
ShowSettings(*) {
    g := Gui("+AlwaysOnTop +ToolWindow", "LayoutFlip — настройки")
    lab := g.Add("Text", "w380", "Горячая клавиша: " FormatHotkey(hotkeyStr))
    rec := g.Add("Button", "w110", "Записать…")
    rec.OnEvent("Click", CaptureHotkey.Bind(lab))
    def := g.Add("Button", "x+8 w170", "Ctrl+Alt по умолчанию")
    def.OnEvent("Click", ResetHotkey.Bind(lab))
    snd := g.Add("Checkbox", (soundOn  ? "Checked " : "") "w380", "Звуковой щелчок при конвертации")
    snd.OnEvent("Click", (c, *) => SaveSetting("Sound", c.Value))
    rty := g.Add("Checkbox", (retypeOn ? "Checked " : "") "w380", "Эффект «стереть и напечатать заново»")
    rty.OnEvent("Click", (c, *) => SaveSetting("Retype", c.Value))
    lay := g.Add("Checkbox", (autoLay  ? "Checked " : "") "w380", "Переключать раскладку ввода после конвертации")
    lay.OnEvent("Click", (c, *) => SaveSetting("AutoLayout", c.Value))
    stp := g.Add("Checkbox", (startupOn ? "Checked " : "") "w380", "Автозагрузка при входе в Windows")
    stp.OnEvent("Click", ToggleStartup)
    g.Show()
}

CaptureHotkey(lab, *) {
    global
    lab.Text := "нажмите клавишу (можно с модификаторами)…"
    ih := InputHook("L1 T20")
    ih.VisibleText := false
    ih.VisibleNonText := false
    ih.Start()
    ih.Wait()
    if (ih.EndReason = "Timeout") {
        lab.Text := "Горячая клавиша: " FormatHotkey(hotkeyStr)
        return
    }
    Hotkey hotkeyStr, "Off"
    hotkeyStr := ih.EndMods ih.EndKey      ; например "<^<!F5"
    Hotkey hotkeyStr, FlipWord
    IniWrite(hotkeyStr, iniPath, "Settings", "Hotkey")
    lab.Text := "Горячая клавиша: " FormatHotkey(hotkeyStr)
}

ResetHotkey(lab, *) {
    global
    Hotkey hotkeyStr, "Off"
    hotkeyStr := "^!"
    Hotkey hotkeyStr, FlipWord
    IniWrite(hotkeyStr, iniPath, "Settings", "Hotkey")
    lab.Text := "Горячая клавиша: " FormatHotkey(hotkeyStr)
}

FormatHotkey(hk) {
    s := hk
    s := StrReplace(s, "<^", "Ctrl+"),  s := StrReplace(s, "<!", "Alt+")
    s := StrReplace(s, "<+", "Shift+"), s := StrReplace(s, "<#", "Win+")
    s := StrReplace(s, "^", "Ctrl+"),   s := StrReplace(s, "!", "Alt+")
    s := StrReplace(s, "+", "Shift+"),  s := StrReplace(s, "#", "Win+")
    return s
}

SaveSetting(key, val) {
    global
    IniWrite(val, iniPath, "Settings", key)
    switch key {
        case "Sound":      soundOn  := val
        case "Retype":     retypeOn := val
        case "AutoLayout": autoLay  := val
    }
}

; ── Автозагрузка: реестр HKCU\\Run ────────────────────────────────
ApplyStartup(on) {
    runKey := "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"
    if on
        RegWrite('"' A_AhkPath '" "' A_ScriptFullPath '"', "REG_SZ", runKey, "LayoutFlip")
    else
        try RegDelete(runKey, "LayoutFlip")
}

ToggleStartup(c, *) {
    global startupOn := c.Value
    IniWrite(startupOn, iniPath, "Settings", "Startup")
    ApplyStartup(startupOn)
}
`;

// ------------------------------------------------------------------
// Установщики «одной командой» (собираются из исходников выше)
// ------------------------------------------------------------------

export function winInstallSource(ahk: string): string {
  return `# LayoutFlip · установка на Windows 11 одной командой.
# Правый клик по файлу → «Выполнить с помощью PowerShell».
# Скрипт: 1) кладёт LayoutFlip.ahk в %AppData%\\LayoutFlip
#         2) ставит AutoHotkey v2 через winget (если его нет)
#         3) прописывает автозагрузку и запускает утилиту
$ErrorActionPreference = "Stop"

$dir = Join-Path $env:APPDATA "LayoutFlip"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$ahkPath = Join-Path $dir "LayoutFlip.ahk"

@'
${ahk}
'@ | Set-Content -LiteralPath $ahkPath -Encoding UTF8
Write-Host "Скрипт записан: $ahkPath"

$candidates = @(
    "$env:ProgramFiles\\AutoHotkey\\v2\\AutoHotkey64.exe",
    "$env:LocalAppData\\Programs\\AutoHotkey\\v2\\AutoHotkey64.exe",
    "$env:ProgramFiles\\AutoHotkey\\AutoHotkey64.exe"
)
$ahkExe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $ahkExe) {
    Write-Host "AutoHotkey v2 не найден — ставлю через winget…"
    winget install -e --id AutoHotkey.AutoHotkey --accept-package-agreements --accept-source-agreements
    $ahkExe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $ahkExe) { throw "AutoHotkey v2 не найден и не установился автоматически." }
Write-Host "Интерпретатор: $ahkExe"

$reg = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"
Set-ItemProperty -Path $reg -Name "LayoutFlip" -Value "\`"$ahkExe\`" \`"$ahkPath\`""
Write-Host "Автозагрузка прописана"

Start-Process -FilePath $ahkExe -ArgumentList "\`"$ahkPath\`""
Write-Host ""
Write-Host "Готово: LayoutFlip висит в трее. Наберите ghbdtn в Блокноте и нажмите Ctrl+Alt."
`;
}

export function macInstallSource(layout: string, main: string, plist: string, build: string, tests: string): string {
  return `#!/bin/bash
# LayoutFlip · установка на macOS одной командой: bash install-macos.sh
# Создаёт проект в ~/LayoutFlip, гоняет юнит-тесты, собирает .app
# и ставит его в /Applications (ярлык появится в Launchpad).
# Если рядом лежит icon_1024.png — нарежется иконка AppIcon.icns.
set -e
DIR="$HOME/LayoutFlip"
mkdir -p "$DIR" && cd "$DIR"
echo "Пишу исходники в $DIR…"

cat > Layout.swift <<'LFLP_LAYOUT'
${layout}
LFLP_LAYOUT

cat > main.swift <<'LFLP_MAIN'
${main}
LFLP_MAIN

cat > Info.plist <<'LFLP_PLIST'
${plist}
LFLP_PLIST

cat > build.sh <<'LFLP_BUILD'
${build}
LFLP_BUILD

cat > Tests.swift <<'LFLP_TESTS'
${tests}
LFLP_TESTS

chmod +x build.sh
echo "Тесты и сборка…"
./build.sh
echo "Установка в /Applications (может спросить пароль)…"
cp -R LayoutFlip.app /Applications/
open /Applications/LayoutFlip.app
echo ""
echo "LayoutFlip запущен: символ ⇄ появился в строке меню."
echo "Разрешите доступ: Настройки → Конфиденциальность и безопасность → Универсальный доступ."
`;
}

export const ROOT_README = `# LayoutFlip — переворот раскладки последнего слова

Фоновая утилита: по хоткею (по умолчанию ⌘⌥ / Ctrl+Alt) последнее набранное
слово конвертируется в противоположную раскладку (ЙЦУКЕН ↔ QWERTY),
раскладка ввода переключается на целевую, звучит тихий щелчок.

## macOS (папка macos/)
    bash install-macos.sh        # всё одной командой: тесты → сборка → установка
Или вручную: положить 5 файлов + icon_1024.png в одну папку и запустить ./build.sh.
Затем: Настройки → Конфиденциальность → Универсальный доступ → включить LayoutFlip.

## Windows 11 (папка windows/)
    правой кнопкой install-windows.ps1 → «Выполнить с помощью PowerShell»
Или вручную: установить AutoHotkey v2 (winget install AutoHotkey.AutoHotkey)
и дважды кликнуть LayoutFlip.ahk. Настройки — в трее → «Настройки…».
Standalone .exe: правый клик по .ahk → Compile Script (Ahk2Exe).

## Общее
- 33 пары букв, регистр сохраняется, «ё» поддерживается
- буфер обмена восстанавливается после каждой конвертации
- сеть не используется вообще; macOS: единственное разрешение — Универсальный доступ
- тесты ядра: macos/Tests.swift (44 проверки, запускаются в build.sh)
`;

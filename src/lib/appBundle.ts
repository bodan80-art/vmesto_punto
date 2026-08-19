// Сборка настоящего macOS-приложения LayoutFlip.app (внутри zip).
// Пользователь получает ОДИН привычный файл: скачал → разархивировал →
// перетащил в «Программы» → запустил. При первом запуске программа один раз
// собирает своё ядро (~10 секунд), дальше ведёт себя как обычное приложение.

import JSZip from "jszip";
import { LAYOUT_SWIFT, SWIFT_SOURCE } from "./sources";

const BUNDLE_PLIST = `<?xml version="1.0" encoding="UTF-8"?>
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
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>CFBundleVersion</key>
    <string>1.2.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.2.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSMinimumSystemVersion</key>
    <string>13.0</string>
</dict>
</plist>
`;

// bash-запускалка внутри .app: один раз собирает ядро, дальше просто запускает его
const LAUNCHER = `#!/bin/bash
# LayoutFlip. При первом запуске программа один раз соберёт себя (~10 секунд).
DIR="$(cd "$(dirname "$0")/.." && pwd)"
RES="$DIR/Resources"
CACHE="$RES/.cache"
mkdir -p "$CACHE" 2>/dev/null || CACHE="$HOME/Library/Caches/LayoutFlip"
mkdir -p "$CACHE"
BIN="$CACHE/LayoutFlip-core"

# Иконка для Launchpad (один раз, по возможности)
if [ ! -f "$RES/AppIcon.icns" ] && [ -f "$RES/AppIcon.png" ]; then
  ( cd "$RES" || exit 0
    mkdir -p AppIcon.iconset
    for s in 16 32 128 256 512; do
      sips -z $s $s AppIcon.png --out "AppIcon.iconset/icon_\${s}x\${s}.png" >/dev/null 2>&1
    done
    sips -z 64 64     AppIcon.png --out "AppIcon.iconset/icon_32x32@2x.png"     >/dev/null 2>&1
    sips -z 256 256   AppIcon.png --out "AppIcon.iconset/icon_128x128@2x.png"   >/dev/null 2>&1
    sips -z 512 512   AppIcon.png --out "AppIcon.iconset/icon_256x256@2x.png"   >/dev/null 2>&1
    sips -z 1024 1024 AppIcon.png --out "AppIcon.iconset/icon_512x512@2x.png"   >/dev/null 2>&1
    iconutil -c icns AppIcon.iconset -o AppIcon.icns >/dev/null 2>&1
    rm -rf AppIcon.iconset
    touch "$DIR" 2>/dev/null
  )
fi

# Ядро программы (один раз)
if [ ! -x "$BIN" ]; then
  if ! command -v swiftc >/dev/null 2>&1; then
    osascript -e 'display dialog "Для первого запуска LayoutFlip нужны «Инструменты командной строки» — ставятся один раз. Нажми ОК: появится системное окно, в нём нажми «Установить» и подожди пару минут. После этого запусти LayoutFlip ещё раз." buttons {"OK"} default button "OK" with title "LayoutFlip" with icon caution' >/dev/null 2>&1
    xcode-select --install 2>/dev/null
    exit 0
  fi
  osascript -e 'display notification "LayoutFlip собирается один раз, ~10 секунд…" with title "LayoutFlip"' >/dev/null 2>&1
  swiftc -O -o "$BIN" "$RES/Layout.swift" "$RES/main.swift" -framework AppKit -framework ServiceManagement 2>"$CACHE/build.log"
fi

if [ -x "$BIN" ]; then
  exec "$BIN"
else
  osascript -e 'display dialog "Не удалось собрать LayoutFlip. Подробности: '"$CACHE"'/build.log" buttons {"OK"} default button "OK" with title "LayoutFlip" with icon caution' >/dev/null 2>&1
  exit 1
fi
`;

function roundedRect(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

/** Рисуем иконку 1024×1024 на canvas и отдаём PNG-байты. */
async function iconPngBytes(): Promise<Uint8Array> {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const x = c.getContext("2d")!;

  // фон — скруглённый квадрат
  const g = x.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#17211b");
  g.addColorStop(1, "#0a0f0c");
  roundedRect(x, 16, 16, size - 32, size - 32, 235);
  x.fillStyle = g;
  x.fill();

  // лёгкая «клавишная» фактура
  x.save();
  roundedRect(x, 16, 16, size - 32, size - 32, 235);
  x.clip();
  x.strokeStyle = "rgba(233,241,234,0.045)";
  x.lineWidth = 2;
  for (let yy = 140; yy < size; yy += 120) {
    x.beginPath();
    x.moveTo(0, yy);
    x.lineTo(size, yy);
    x.stroke();
  }
  // мягкий блик сверху
  const hl = x.createLinearGradient(0, 0, 0, 420);
  hl.addColorStop(0, "rgba(255,255,255,0.09)");
  hl.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = hl;
  x.fillRect(0, 0, size, 420);
  x.restore();

  const cx = size / 2;
  const cy = size / 2 + 10;
  const L = 300; // длина стрелки
  const T = 78; // толщина

  const arrow = (y: number, dir: 1 | -1, color: string) => {
    const x0 = cx - (dir * L) / 2;
    const x1 = cx + (dir * L) / 2;
    x.strokeStyle = color;
    x.fillStyle = color;
    x.lineWidth = T;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(x0, y);
    x.lineTo(x1 - dir * 70, y);
    x.stroke();
    // наконечник
    const tip = x1 + dir * 34;
    x.beginPath();
    x.moveTo(tip, y);
    x.lineTo(x1 - dir * 78, y - 62);
    x.lineTo(x1 - dir * 78, y + 62);
    x.closePath();
    x.fill();
  };

  arrow(cy - 150, 1, "#ffb454"); // верхняя — латунная, вправо
  arrow(cy + 150, -1, "#5eead4"); // нижняя — нефритовая, влево

  const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b as Blob), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Наполняет переданный zip папкой LayoutFlip.app (настоящий macOS-бандл). */
export async function fillMacAppFolder(zip: JSZip) {
  const contents = zip.folder("LayoutFlip.app")!.folder("Contents")!;

  contents.file("Info.plist", BUNDLE_PLIST);
  contents.file("MacOS/LayoutFlip", LAUNCHER, { unixPermissions: "755" });
  contents.file("Resources/Layout.swift", LAYOUT_SWIFT);
  contents.file("Resources/main.swift", SWIFT_SOURCE);

  try {
    contents.file("Resources/AppIcon.png", await iconPngBytes());
  } catch {
    /* иконка необязательна */
  }
}

/** Собрать и скачать LayoutFlip.app.zip — один привычный файл программы. */
export async function downloadMacApp() {
  const zip = new JSZip();
  await fillMacAppFolder(zip);
  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    platform: "UNIX",
  });
  saveBlob("LayoutFlip.app.zip", blob);
}

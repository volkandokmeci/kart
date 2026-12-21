#!/usr/bin/env bash
# İndirilebilir dosyaları üretir: PDF özgeçmiş ve dijital basın kiti (ZIP).
# Gerekenler: google-chrome (veya chromium), python3, zip. GitHub Actions'ta otomatik çalışır.
# Kullanım: bash tools/indirilebilirler.sh   (önce: node tools/build.mjs)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/assets/dosyalar"
mkdir -p "$OUT"
CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser)"
PORT=8799
python3 -m http.server "$PORT" --directory "$ROOT" >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
"$CHROME" --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$OUT/can-volkan-dokmeci-ozgecmis.pdf" "http://localhost:$PORT/ozgecmis/" 2>/dev/null
TMP="$(mktemp -d)"
KIT="$TMP/can-volkan-dokmeci-basin-kiti"
mkdir -p "$KIT"
cp "$ROOT/basin-odasi/biyografi.txt" "$KIT/biyografiler.txt"
cp "$OUT/can-volkan-dokmeci-ozgecmis.pdf" "$KIT/ozgecmis.pdf"
cp "$ROOT/assets/img/portrait-1254.jpg" "$KIT/portre-can-volkan-dokmeci.jpg"
cp "$ROOT/assets/img/og-image.jpg" "$KIT/tanitim-gorseli-1200x630.jpg"
cp "$ROOT/assets/img/cvd.png" "$KIT/cvd-monogram.png"
cat > "$KIT/OKUBENI.txt" <<TXT
Can Volkan Dökmeci — Dijital basın kiti
Kaynak: https://canvolkandokmeci.com/basin-odasi/

biyografiler.txt                Kısa (50), orta (150), uzun (300 kelime) ve İngilizce biyografi
ozgecmis.pdf                    Özgeçmiş
portre-can-volkan-dokmeci.jpg   Portre (1254 x 1254 piksel)
tanitim-gorseli-1200x630.jpg    Tanıtım görseli
cvd-monogram.png                CVD monogramı

Fotoğraflar haber ve tanıtım amacıyla "Can Volkan Dökmeci" adı belirtilerek kullanılabilir.
İletişim: volkandokmeci@yakom.org.tr
TXT
rm -f "$OUT/can-volkan-dokmeci-basin-kiti.zip"
(cd "$TMP" && zip -qrX "$OUT/can-volkan-dokmeci-basin-kiti.zip" "can-volkan-dokmeci-basin-kiti")
rm -rf "$TMP"
echo "Üretildi: $(ls -1 "$OUT" | tr '\n' ' ')"

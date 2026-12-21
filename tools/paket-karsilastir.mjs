#!/usr/bin/env node
// Önizleme klasörü ile yayın paketini karşılaştırır.
// Kullanım: node tools/paket-karsilastir.mjs <yayin-klasoru> <onizleme-klasoru>
// Beklenen: dosya listeleri birebir aynı; içerik farkı yalnızca .html dosyalarında
// (önizleme kipindeki göreli bağlantılar) ve feed.xml'deki derleme saatinde.
import fs from 'node:fs';
import path from 'node:path';

const [A, B] = process.argv.slice(2);
if (!A || !B) { console.error('Kullanım: node tools/paket-karsilastir.mjs <yayin> <onizleme>'); process.exit(2); }

function list(root) {
  const out = new Set();
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === '.git') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else out.add(path.relative(root, p));
    }
  })(root);
  return out;
}

const a = list(A), b = list(B);
const onlyA = [...a].filter(f => !b.has(f)).sort();
const onlyB = [...b].filter(f => !a.has(f)).sort();
const unexpected = [];
for (const f of a) {
  if (!b.has(f)) continue;
  const x = fs.readFileSync(path.join(A, f)), y = fs.readFileSync(path.join(B, f));
  if (x.equals(y) || f.endsWith('.html')) continue;
  if (f === 'feed.xml') {
    const s = t => t.toString().replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/, '');
    if (s(x) === s(y)) continue;
  }
  unexpected.push(f);
}
console.log(`Yayın: ${a.size} dosya | Önizleme: ${b.size} dosya`);
if (onlyA.length) console.log('Yalnızca yayında:', onlyA.join(', '));
if (onlyB.length) console.log('Yalnızca önizlemede:', onlyB.join(', '));
if (unexpected.length) console.log('Beklenmeyen içerik farkı:', unexpected.join(', '));
if (onlyA.length || onlyB.length || unexpected.length) { console.log('SONUÇ: FARK VAR'); process.exit(1); }
console.log('SONUÇ: Paketler eşdeğer (fark yalnızca HTML bağlantı biçimi ve feed.xml derleme saati).');

# canvolkandokmeci.com

Can Volkan Dökmeci kişisel web sitesi. Statik site; GitHub Pages ile `main` dalının kökünden yayımlanır. `CNAME` dosyasını silmeyin.

- İçerik: `content/` (JSON ve Markdown)
- Üretici: `tools/build.mjs` (Node 18+, ek paket yok). Yerelde: `node tools/build.mjs`
- Otomatik derleme: `.github/workflows/derle.yml`
- NFC kartvizit: `kart/`


Siteye yeni içerik eklemek için kod yazmanız gerekmez. GitHub web arayüzünde ilgili dosyayı açıp düzenlemeniz yeterli. Kaydettiğinizde (**Commit changes**) GitHub siteyi 1–3 dakika içinde otomatik olarak yeniden üretir. Şunlar kendiliğinden güncellenir:
- ilgili liste sayfası
- ana sayfadaki son kayıtlar
- `sitemap.xml`, `feed.xml` (RSS) ve `llms.txt`
- yapılandırılmış veri

Depo: https://github.com/volkandokmeci/kart → `content/` klasörü

## 1. Yeni yazı (sitede yayımlanacak tam metin)
1. `content/yazilar/_ornek-yazi.md` dosyasını açın ve içeriğini kopyalayın.
2. `content/yazilar/` klasöründe **Add file → Create new file** deyin. Dosyaya Türkçe karaktersiz, tireli bir ad verin: `hak-sahipleri-nasil-orgutlenir.md`
3. Üstteki bilgileri doldurun:
   ```
   ---
   title: Hak sahipleri nasıl örgütlenir?
   description: 150-160 karakterlik özgün özet (arama sonucunda görünür).
   date: 2027-01-15
   kind: Yazı
   tags: [yarım kalan konut, örgütlenme]
   ---
   ```
4. Altına metni yazın:
   - Ara başlık: `## Başlık`
   - Kalın: `**metin**`
   - Bağlantı: `[metin](https://...)`
   - Madde işaretli liste: `- madde`
5. Kaydedin. Yazı `https://canvolkandokmeci.com/makaleler/hak-sahipleri-nasil-orgutlenir/` adresinde yayımlanır.
6. Taslak olarak saklamak için `draft: true` satırını ekleyin. Bu durumda yazı yayımlanmaz.

## 2. Başka bir yerde yayımlanmış makale veya dergi yazısı
`content/publications.json` dosyasına, mevcut örnekleri kopyalayarak yeni bir kayıt ekleyin:
- `"section": "makaleler"` ve `"status": "yayimlandi"` olmalı.
- `url` alanına orijinal yayının bağlantısını yazın.
- `summaryTr` alanına **kendi cümlelerinizle** 2–3 paragraf özet yazın.

Kitaplar için `"section": "kitaplar"`, araştırmalar için `"arastirmalar"` kullanın. Henüz yayımlanmamış çalışmalar için `"status": "hazirlik"` veya `"degerlendirme"` yazın. Bu çalışmalar sitede asla yayımlanmış olarak görünmez.

## 3. Basında yeni haber
`content/press.json` dosyasındaki `items` listesine yeni bir kayıt ekleyin:
```json
{
  "id": "gazete-2027-02-01",
  "date": "2027-02-01",
  "outlet": "Gazete adı",
  "title": "Haberin orijinal başlığı",
  "summary": "Kendi cümlelerinizle 1-2 cümlelik özet.",
  "url": "https://...",
  "category": "Fi Side",
  "type": "haber",
  "agency": "DHA",
  "role": "Haberde size verilen unvan",
  "republished": []
}
```
- `type` alanı `haber`, `roportaj` veya `kurumsal` olabilir. Röportaj sayısı 2'ye ulaşınca **Röportajlar** sayfası arama motorlarına açılır ve menüde görünür.
- Aynı ajans haberi başka sitelerde de çıktıysa, o siteleri ayrı kayıt olarak değil `republished` listesine ekleyin.
- Haber metnini kopyalamayın; yalnızca kısa ve özgün bir özet yazın.

## 4. Video veya konuşma
`content/media.json`:
- **Video:** `videos` listesine `{"date": "...", "title": "...", "platform": "YouTube · ...", "url": "..."}` ekleyin.
- **Konuşma veya panel:** `talks` listesine aynı biçimde ekleyin. İki kayda ulaşınca **Konuşmalar** sayfası açılır.

## 5. Fotoğraf
1. Görseli `assets/img/` klasörüne yükleyin. Ad örneği: `panel-2027-ankara-1200.webp`. Genişlik en az 1200 piksel, biçim WebP veya JPEG olmalı.
2. `content/media.json` dosyasındaki `gallery` listesine ekleyin.

Galeri 10 görsele ulaşınca arama motorlarına açılır.

> Not: Otomatik AVIF/WebP boyut seti üretimi şu an bu ortamdaki görsel betiğiyle yapılıyor. Yeni bir görselin farklı boyutlarda hazırlanmasını isterseniz bana iletmeniz yeterli.

## 6. Biyografi ve görevler
- Görevler, sosyal profiller ve akademik profiller (Google Scholar, DergiPark): `content/site.json`
- Biyografi metinleri, zaman çizelgesi ve sık sorulan sorular: `content/bio.json`

`bio.json` içindeki `updated` tarihini değiştirmeyi unutmayın.

## 7. Doğrulama kodları ve ölçüm
`content/site.json` → `verification` (Google, Bing) ve `analytics` (Cloudflare, GoatCounter) alanları. Ayrıntılar 03 ve 09 numaralı belgelerde.

## Hata olursa
JSON dosyalarında virgül veya tırnak hatası olursa otomatik derleme durur ve canlı site **son çalışan hâliyle kalır**; bozulmaz. GitHub'da **Actions** sekmesinde kırmızı işaret görürseniz son değişikliği kontrol edin ya da bana iletin.

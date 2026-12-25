#!/usr/bin/env node
/*
  Can Volkan Dökmeci kişisel web sitesi — statik site üreticisi
  -------------------------------------------------------------
  Kullanım:  node tools/build.mjs            (siteyi depo köküne üretir)
             node tools/build.mjs --preview  (bağlantıları .../index.html biçiminde üretir; yerel önizleme için)

  İçerik kaynakları:  content/*.json  ve  content/yazilar/*.md
  Üretilenler:        tüm sayfalar, sitemap.xml, feed.xml, robots.txt, llms.txt,
                      manifest.webmanifest, 404.html, basin-odasi/biyografi.txt
  Ek paket gerekmez (Node 18+).
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PREVIEW = process.argv.includes('--preview');
const OUT = ROOT;
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const site = read('content/site.json');
const bio = read('content/bio.json');
const press = read('content/press.json').items.slice().sort((a, b) => b.date.localeCompare(a.date));
const pubs = read('content/publications.json').items;
const media = read('content/media.json');
const insta = read('content/instagram.json');
const reports = fs.existsSync(path.join(ROOT, 'content/reports.json')) ? read('content/reports.json').items.slice().sort((a, b) => b.date.localeCompare(a.date)) : [];
const events = (media.events || []).slice().sort((a, b) => b.date.localeCompare(a.date));
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const posts = loadPosts();
const URL_ = site.url.replace(/\/$/, '');
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const PERSON_ID = `${URL_}/#person`;
const WEBSITE_ID = `${URL_}/#website`;
const ORG = { yakomder: `${URL_}/#yakomder`, fiside: `${URL_}/#fiside` };
const written = new Set();
const CV_PDF = '/assets/dosyalar/can-volkan-dokmeci-ozgecmis.pdf';
const PRESS_ZIP = '/assets/dosyalar/can-volkan-dokmeci-basin-kiti.zip';

/* ---------- Yardımcılar ---------- */
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function trDate(iso) { const [y, m, d] = iso.split('-').map(Number); return `${d} ${AYLAR[m - 1]} ${y}`; }
function enDate(iso) { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; }
function rfc822(iso) { return new Date(iso + 'T09:00:00+03:00').toUTCString(); }
const abs = (p) => URL_ + p;
/* Site içi bağlantı: önizleme kipinde klasör bağlantıları index.html'e çevrilir */
function href(p, from = '/') {
  if (!PREVIEW) return p;
  const rel = path.posix.relative(from.endsWith('/') ? from : path.posix.dirname(from), p.split('#')[0]) || '.';
  const hash = p.includes('#') ? '#' + p.split('#')[1] : '';
  return (p.split('#')[0].endsWith('/') ? (rel === '.' ? '' : rel + '/') + 'index.html' : rel) + hash;
}
function slugify(s) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return s.replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => map[c]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/* ---------- Görseller ---------- */
const IMG = {
  portrait: { w: 1254, h: 1254, widths: [400, 720, 1080, 1254] },
  office: { w: 1400, h: 1050, widths: [640, 1000, 1400] },
  book: { w: 600, h: 933, widths: [300, 600] },
  'yakom-kimse': { w: 562, h: 1000, widths: [420, 562] },
  'yakom-harita': { w: 562, h: 1000, widths: [420, 562] },
  'fiside-cagri': { w: 760, h: 950, widths: [420, 760] },
  'fiside-duyuru': { w: 672, h: 950, widths: [420, 672] },
};
for (const k of ['fiside', 'yakom']) for (const p of insta[k].posts) IMG[p.image] = { w: 474, h: 632, widths: [300, 474] };
function picture(name, alt, { sizes = '100vw', eager = false, cls = '', from = '/' } = {}) {
  const im = IMG[name];
  const base = (w, ext) => href(`/assets/img/${name}-${w}.${ext}`, from);
  const set = (ext) => im.widths.map((w) => `${base(w, ext)} ${w}w`).join(', ');
  const mid = im.widths[Math.min(1, im.widths.length - 1)];
  const h = Math.round((im.h * mid) / im.w);
  return `<picture${cls ? ` class="${cls}"` : ''}><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${base(mid, 'webp')}" width="${mid}" height="${h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'}></picture>`;
}
const imgAbs = (name, w) => abs(`/assets/img/${name}-${w}.${name === 'portrait' ? 'jpg' : 'webp'}`);

/* ---------- Markdown yazıları ---------- */
function loadPosts() {
  const dir = path.join(ROOT, 'content/yazilar');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!m) throw new Error(`${f}: ön bilgi (---) bloğu bulunamadı`);
    const meta = {};
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':'); if (i < 0) continue;
      const k = line.slice(0, i).trim(); let v = line.slice(i + 1).trim();
      if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
      else v = v.replace(/^["']|["']$/g, '');
      meta[k] = v;
    }
    for (const k of ['title', 'description', 'date']) if (!meta[k]) throw new Error(`${f}: '${k}' alanı zorunludur`);
    if (meta.draft === 'true') return null;
    return { ...meta, slug: meta.slug || slugify(f.replace(/\.md$/, '')), html: md(m[2]), section: ['gorusler', 'cozum-onerileri'].includes(meta.section) ? meta.section : 'makaleler', status: 'yayimlandi', kind: meta.kind || 'Yazı', hosted: true, lang: meta.lang || 'tr', authorAs: site.name };
  }).filter(Boolean);
}
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, (_, t, u) => `<a href="${u}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${t}</a>`);
}
function md(src) {
  const out = []; let list = null; let para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } if (list) { out.push(`<${list.t}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; } };
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (!t) { flush(); continue; }
    let m;
    if ((m = t.match(/^(#{2,4})\s+(.*)$/))) { flush(); const n = m[1].length; out.push(`<h${n} id="${slugify(m[2])}">${inline(m[2])}</h${n}>`); continue; }
    if ((m = t.match(/^>\s?(.*)$/))) { flush(); out.push(`<blockquote><p>${inline(m[1])}</p></blockquote>`); continue; }
    if ((m = t.match(/^[-*]\s+(.*)$/))) { if (para.length) flush(); if (!list || list.t !== 'ul') { flush(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = t.match(/^\d+[.)]\s+(.*)$/))) { if (para.length) flush(); if (!list || list.t !== 'ol') { flush(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    if (list) flush();
    para.push(t);
  }
  flush();
  return out.join('\n');
}

/* ---------- Veri kümeleri ---------- */
const byDate = (a, b) => b.date.localeCompare(a.date);
const articles = [
  ...pubs.filter((p) => p.section === 'makaleler' && p.status === 'yayimlandi'),
  ...posts.filter((p) => p.section === 'makaleler'),
].sort(byDate);
const FEAT = site.featuredReport || null;
const report = FEAT ? posts.find((p) => p.slug === FEAT.slug) : null;
if (FEAT && !report) throw new Error(`featuredReport: ${FEAT.slug} yazısı bulunamadı`);
const doiUrl = (d) => `https://doi.org/${d}`;
const EN_REPORT = '/en/housing-completion-model-2027/';
const inSection = (sec) => [...pubs.filter((p) => (p.section === sec || (p.alsoIn || []).includes(sec)) && p.status === 'yayimlandi'), ...posts.filter((p) => p.section === sec)].sort(byDate);
const opinions = inSection('gorusler');
const proposals = inSection('cozum-onerileri');
const books = pubs.filter((p) => p.section === 'kitaplar');
const research = pubs.filter((p) => p.section === 'arastirmalar');
const interviews = press.filter((p) => p.type === 'roportaj');
const STATUS = { yayimlandi: 'Yayımlandı', hazirlik: 'Hazırlık aşamasında', degerlendirme: 'Değerlendirme sürecinde' };
const articlePath = (a) => `/${a.section}/${a.slug}/`;
const SECTION_LABEL = { makaleler: 'Makaleler', gorusler: 'Görüş ve analizler', 'cozum-onerileri': 'Çözüm önerileri' };
const allArticles = [...articles, ...posts.filter((p) => p.section !== 'makaleler'), ...pubs.filter((p) => ['gorusler', 'cozum-onerileri'].includes(p.section) && p.status === 'yayimlandi')];

/* ---------- Gezinme ---------- */
const TH = site.indexThreshold || 1;
const GTH = site.galleryThreshold || 6;
const NAV = [
  { label: 'Hakkımda', path: '/hakkimda/', children: [{ label: 'Hakkımda', path: '/hakkimda/' }, { label: 'Özgeçmiş', path: '/ozgecmis/' }] },
  { label: 'Çalışmalarım', path: '/calismalarim/', children: [{ label: 'Tüm çalışmalar', path: '/calismalarim/' }, { label: 'Sivil toplum', path: '/sivil-toplum/' }, { label: 'Fi Side', path: '/fi-side/' }, { label: 'YAKOMDER', path: '/yakom/' }] },
  { label: 'Yayınlar', path: '/yayinlar/', children: [
    { label: 'Tüm yayınlar', path: '/yayinlar/' },
    ...(articles.length >= TH ? [{ label: 'Makaleler', path: '/makaleler/' }] : []),
    ...(opinions.length >= TH ? [{ label: 'Görüş ve analizler', path: '/gorusler/' }] : []),
    ...(proposals.length >= TH ? [{ label: 'Çözüm önerileri', path: '/cozum-onerileri/' }] : []),
    ...(books.length >= TH ? [{ label: 'Kitaplar', path: '/kitaplar/' }] : []),
    ...(research.length >= TH ? [{ label: 'Araştırmalar', path: '/arastirmalar/' }] : []),
    ...(reports.length >= TH ? [{ label: 'Faaliyet raporları', path: '/faaliyet-raporlari/' }] : []),
  ] },
  { label: 'Medya', path: '/basinda-ben/', children: [
    { label: 'Basında', path: '/basinda-ben/' },
    ...(interviews.length >= TH ? [{ label: 'Röportajlar', path: '/roportajlar/' }] : []),
    ...(media.talks.length >= TH ? [{ label: 'Konuşmalar', path: '/konusmalar/' }] : []),
    { label: 'Videolar', path: '/videolar/' },
    ...(events.length >= TH ? [{ label: 'Etkinlikler', path: '/etkinlikler/' }] : []),
    ...(media.gallery.length >= GTH ? [{ label: 'Galeri', path: '/galeri/' }] : []),
  ] },
  { label: 'Basın Odası', path: '/basin-odasi/' },
  { label: 'İletişim', path: '/iletisim/' },
];

/* ---------- JSON-LD ---------- */
function personLd() {
  return {
    '@type': 'Person', '@id': PERSON_ID, name: site.name, alternateName: site.alternateName,
    givenName: 'Can Volkan', familyName: 'Dökmeci', url: `${URL_}/`,
    image: { '@type': 'ImageObject', '@id': `${URL_}/#portrait`, url: imgAbs('portrait', 1080), width: 1080, height: 1080, caption: site.name },
    description: bio.bio50, jobTitle: site.roles, knowsAbout: site.knowsAbout,
    knowsLanguage: ['tr', 'en'], email: `mailto:${site.email}`,
    affiliation: [{ '@id': ORG.yakomder }, { '@id': ORG.fiside }],
    sameAs: site.sameAs, mainEntityOfPage: `${URL_}/`,
  };
}
function orgsLd() {
  const y = site.organizations.yakomder, f = site.organizations.fiside;
  return [
    { '@type': 'NGO', '@id': ORG.yakomder, name: y.name, alternateName: y.alternateName, url: y.url, foundingDate: y.foundingDate, foundingLocation: y.location, founder: { '@id': PERSON_ID }, sameAs: y.sameAs },
    { '@type': 'Organization', '@id': ORG.fiside, name: f.name, alternateName: f.alternateName, url: f.url, foundingDate: f.foundingDate, foundingLocation: f.location, sameAs: f.sameAs,
      member: { '@type': 'OrganizationRole', member: { '@id': PERSON_ID }, roleName: 'Yönetim Kurulu Başkanı', startDate: f.foundingDate } },
  ];
}
function websiteLd() {
  return { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${URL_}/`, name: site.name, alternateName: 'canvolkandokmeci.com', inLanguage: ['tr-TR', 'en'], publisher: { '@id': PERSON_ID }, about: { '@id': PERSON_ID } };
}
function crumbsLd(pagePath, crumbs) {
  return { '@type': 'BreadcrumbList', '@id': `${abs(pagePath)}#breadcrumb`, itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })) };
}
function itemList(items) {
  return { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: it.url, name: it.name })) };
}

/* ---------- Ortak parçalar ---------- */
function navHtml(current) {
  const isIn = (it) => current === it.path || (it.children || []).some((c) => current === c.path) || (it.path !== '/' && current.startsWith(it.path));
  return `<nav class="nav" id="site-nav" aria-label="Ana menü"><ul class="nav-list">${NAV.map((it) => {
    const active = isIn(it);
    if (!it.children) return `<li><a href="${href(it.path, current)}"${current === it.path ? ' aria-current="page"' : ''}${active ? ' class="is-active"' : ''}>${esc(it.label)}</a></li>`;
    const id = 'sub-' + slugify(it.label);
    return `<li class="has-sub"><a href="${href(it.path, current)}"${active ? ' class="is-active"' : ''}>${esc(it.label)}</a><button class="sub-toggle" type="button" aria-expanded="false" aria-controls="${id}"><span class="sr-only">${esc(it.label)} alt menüsü</span></button><ul class="sub" id="${id}">${it.children.map((c) => `<li><a href="${href(c.path, current)}"${current === c.path ? ' aria-current="page"' : ''}>${esc(c.label)}</a></li>`).join('')}</ul></li>`;
  }).join('')}<li class="nav-lang"><a href="${href('/en/', current)}" hreflang="en" lang="en">EN</a></li></ul></nav>`;
}
function headerHtml(current, lang) {
  const home = lang === 'en' ? '/en/' : '/';
  return `<header class="site-header"><div class="wrap header-in"><a class="brand" href="${href(home, current)}" aria-label="${esc(site.name)}, ${lang === 'en' ? 'home' : 'ana sayfa'}"><img src="${href('/assets/img/cvd.webp', current)}" width="58" height="30" alt=""><span class="brand-name">Can Volkan <strong>Dökmeci</strong></span></a>${lang === 'en' ? `<nav class="nav nav-en" aria-label="Language"><ul class="nav-list"><li><a href="${href('/', current)}" hreflang="tr" lang="tr">Türkçe</a></li></ul></nav>` : `<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span class="nav-toggle-bars" aria-hidden="true"></span><span class="sr-only">Menü</span></button>${navHtml(current)}<button class="ara-ac" type="button" aria-haspopup="dialog"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="5"/><path d="m10.6 10.6 4.2 4.2"/></svg><span>Ara</span><kbd aria-hidden="true">Ctrl K</kbd></button>`}</div></header>`;
}
function footerHtml(current, lang) {
  if (lang === 'en') return `<footer class="site-footer site-footer-en"><div class="wrap"><p>© ${BUILD_DATE.slice(0, 4)} ${esc(site.name)} · <a href="${href('/', current)}" hreflang="tr" lang="tr">Türkçe site</a> · <a href="mailto:${site.email}">${site.email}</a></p></div></footer>`;
  const cols = [
    ['Kişisel', [['Hakkımda', '/hakkimda/'], ['Özgeçmiş', '/ozgecmis/'], ['Basın Odası', '/basin-odasi/'], ['İletişim', '/iletisim/'], ['English', '/en/']]],
    ['Çalışmalar', [['Sivil toplum', '/sivil-toplum/'], ['Fi Side', '/fi-side/'], ['YAKOMDER', '/yakom/'], ['Yayınlar', '/yayinlar/'], ['Basında', '/basinda-ben/']]],
    ['Bağlantılar', site.social.map((s) => [s.label, s.url])],
  ];
  return `<footer class="site-footer"><div class="wrap foot-in"><div class="foot-grid"><div class="foot-brand"><img src="${href('/assets/img/cvd.webp', current)}" width="58" height="30" alt=""><p class="foot-name">${esc(site.name)}</p><p>${esc(site.slogan)}</p></div>${cols.map(([h, links]) => `<div><h2 class="foot-h">${h}</h2><ul>${links.map(([t, u]) => `<li><a href="${u.startsWith('http') ? u : href(u, current)}"${u.startsWith('http') ? ' rel="me noopener"' : ''}>${esc(t)}</a></li>`).join('')}</ul></div>`).join('')}</div><div class="foot-meta"><p>© ${BUILD_DATE.slice(0, 4)} ${esc(site.name)}. Kişisel web sitesi; kurumsal açıklamalar ilgili kuruluşların resmî kanallarından takip edilmelidir.</p><p><a href="${href('/feed.xml', current)}">RSS</a> · <a href="${href('/sitemap.xml', current)}">Site haritası</a> · Son güncelleme: <time datetime="${BUILD_DATE}">${trDate(BUILD_DATE)}</time></p></div></div></footer>`;
}
function crumbsHtml(crumbs, current, lang = 'tr') {
  if (crumbs.length < 2) return '';
  return `<nav class="crumbs" aria-label="${lang === 'en' ? 'Breadcrumb' : 'Sayfa yolu'}"><ol>${crumbs.map((c, i) => i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${href(c.path, current)}">${esc(c.name)}</a></li>`).join('')}</ol></nav>`;
}

/* ---------- Sayfa şablonu ---------- */
const pagesOut = [];
/* Sayfa başındaki page-head bloğunu (metin aynen) koyu başlık bandına taşır */
function masthead(o, crumbs) {
  const m = !o.hero && !o.light && o.body.match(/<div class="page-head">[\s\S]*?<\/div>/);
  if (!m) return { head: o.hero ? '' : `<div class="wrap">${crumbsHtml(crumbs, o.path, o.lang)}</div>`, body: o.body };
  return { head: `<div class="masthead">${o.emblem ? '' : '<canvas class="wire" data-wire="band" aria-hidden="true"></canvas>'}${o.emblem ? `<img class="masthead-emblem" src="${href(`/assets/img/${o.emblem}-logo-400.webp`, o.path)}" width="400" height="${o.emblem === 'yakom' ? 383 : 400}" alt="" fetchpriority="low">` : ''}<div class="wrap">${crumbsHtml(crumbs, o.path, o.lang)}${m[0]}</div></div>`, body: o.body.replace(m[0], '') };
}
function page(o) {
  const lang = o.lang || 'tr';
  const url = abs(o.path);
  const pageCls = [o.bodyClass, o.path === '/404.html' ? 'p-404' : 'p-' + (o.path.split('/')[1] || 'ana'), o.light && 'is-light'].filter(Boolean).join(' ');
  const crumbs = o.crumbs || [{ name: 'Ana sayfa', path: '/' }, { name: o.h1, path: o.path }];
  const mast = masthead(o, crumbs);
  const ogImage = o.ogImage || abs('/assets/img/og-image.jpg');
  const robots = o.index === false ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const webPage = { '@type': o.pageType || 'WebPage', '@id': `${url}#webpage`, url, name: o.title, description: o.description, inLanguage: lang === 'en' ? 'en' : 'tr-TR', isPartOf: { '@id': WEBSITE_ID }, about: { '@id': PERSON_ID }, primaryImageOfPage: { '@id': `${URL_}/#portrait` }, ...([o.pageType].flat().includes('ProfilePage') ? {} : { dateModified: o.modified || BUILD_DATE }), ...(crumbs.length > 1 ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}), ...(o.webPageExtra || {}) };
  const graph = [webPage, ...(crumbs.length > 1 ? [crumbsLd(o.path, crumbs)] : []), ...(o.ld || [])];
  if (o.withIdentity) graph.push(personLd(), ...orgsLd(), websiteLd());
  const alt = o.alternates ? o.alternates.map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${abs(a.path)}">`).join('\n') : '';
  const v = site.verification, a = site.analytics;
  const verify = o.path === '/' ? [v.google && `<meta name="google-site-verification" content="${esc(v.google)}">`, v.bing && `<meta name="msvalidate.01" content="${esc(v.bing)}">`, v.yandex && `<meta name="yandex-verification" content="${esc(v.yandex)}">`].filter(Boolean).join('\n') : '';
  const scriptSrc = ["'self'", a.cloudflareToken && 'https://static.cloudflareinsights.com', a.goatcounterCode && 'https://gc.zgo.at'].filter(Boolean).join(' ');
  const connectSrc = ["'self'", a.cloudflareToken && 'https://cloudflareinsights.com', a.goatcounterCode && `https://${a.goatcounterCode}.goatcounter.com`].filter(Boolean).join(' ');
  const csp = `default-src 'self'; script-src ${scriptSrc}; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src ${connectSrc}; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests`;
  const analytics = [
    a.cloudflareToken && `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(a.cloudflareToken)}"}'></script>`,
    a.goatcounterCode && `<script data-goatcounter="https://${esc(a.goatcounterCode)}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>`,
  ].filter(Boolean).join('\n');
  const html = `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'tr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<meta name="robots" content="${robots}">
<meta name="author" content="${esc(site.name)}">
<link rel="canonical" href="${url}">
${alt}
${verify}
<meta name="theme-color" content="#310B17">
<link rel="icon" href="${href('/favicon.ico', o.path)}" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="${href('/assets/img/favicon-32.png', o.path)}">
<link rel="apple-touch-icon" href="${href('/apple-touch-icon.png', o.path)}">
<link rel="manifest" href="${href('/manifest.webmanifest', o.path)}">
<link rel="alternate" type="application/rss+xml" title="${esc(site.name)} — Yazılar ve basın" href="${abs('/feed.xml')}">
<link rel="preload" href="${href('/assets/fonts/source-serif-4-display-latin.woff2', o.path)}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${href('/assets/fonts/manrope-latin.woff2', o.path)}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${href('/assets/css/site.css', o.path)}?v=${BUILD_DATE}">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'tr_TR'}">
<meta property="og:title" content="${esc(o.ogTitle || o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(site.name)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.ogTitle || o.title)}">
<meta name="twitter:description" content="${esc(o.description)}">
<meta name="twitter:image" content="${ogImage}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>
<body class="${pageCls}">
<a class="skip" href="#main">${lang === 'en' ? 'Skip to content' : 'İçeriğe geç'}</a>
${headerHtml(o.path, lang)}
<main id="main">
${mast.head}
${mast.body}
</main>
${footerHtml(o.path, lang)}
<script src="${href('/assets/js/site.js', o.path)}?v=${BUILD_DATE}" defer></script>
${analytics}
</body>
</html>
`;
  write(o.path === '/404.html' ? '404.html' : o.path.replace(/^\//, '') + 'index.html', html);
  if (o.index !== false && lang === 'tr' && o.path !== '/404.html') indexPage(o);
  pagesOut.push({ path: o.path, index: o.index !== false, modified: o.modified || BUILD_DATE, images: o.sitemapImages || [], alternates: o.alternates, title: o.title, description: o.description, priority: o.priority });
}

/* ---------- Arama dizini: her sayfa başlıklarına göre bölünür; ziyaretçi aramayı açınca indirilir ---------- */
const searchIndex = [];
function plain(h) { return h.replace(/<(svg|canvas|button|script)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
function indexPage(o) {
  const u = PREVIEW ? o.path.slice(1) + 'index.html' : o.path.slice(1);
  const parts = o.body.split(/(?=<h[123][ >])/);
  parts.forEach((part, i) => {
    const m = part.match(/^<h([123])[^>]*>([\s\S]*?)<\/h\1>/);
    if (!m) return;
    const text = plain(part.slice(m[0].length));
    searchIndex.push({ u, p: o.path === '/' ? 'Ana sayfa' : o.h1, h: plain(m[2]), x: text.slice(0, 900), n: Number(m[1]) });
  });
}

/* ---------- Bileşenler ---------- */
const sec = (cls, inner, id = '') => `<section class="section ${cls}"${id ? ` id="${id}"` : ''}><div class="wrap">${inner}</div></section>`;
const head2 = (kicker, title, lead = '', id = '') => `<header class="sec-head"><p class="kicker">${esc(kicker)}</p><h2${id ? ` id="${id}"` : ''}>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
const ext = (u, t, cls = '', lang = 'tr') => `<a href="${u}" rel="noopener"${cls ? ` class="${cls}"` : ''} data-track="cikis">${t}<span class="sr-only"> (${lang === 'en' ? 'external site' : 'yeni kaynakta açılır'})</span></a>`;
const ilink = (p, t, from, cls = '') => `<a href="${href(p, from)}"${cls ? ` class="${cls}"` : ''}>${t}</a>`;
function pressItem(p, from, hl = 3) {
  const typeLabel = { haber: 'Haber', roportaj: 'Röportaj', kurumsal: 'Kurumsal duyuru' }[p.type];
  return `<article class="press-item" data-outlet><div class="press-meta"><time datetime="${p.date}">${trDate(p.date)}</time><span class="tag">${typeLabel}</span>${p.agency ? `<span class="tag tag-quiet">${esc(p.agency)} kaynaklı</span>` : ''}</div><h${hl}><a href="${p.url}" rel="noopener" data-track="basin">${esc(p.title)}</a></h${hl}><p class="press-outlet">${esc(p.outlet)} · ${esc(p.category)} · Sıfat: ${esc(p.role)}</p><p>${esc(p.summary)}</p>${p.republished.length ? `<p class="small muted">Ayrıca yayımlayan: ${p.republished.map((r) => `<a href="${r.url}" rel="noopener" data-track="basin">${esc(r.outlet)}</a>`).join(', ')}</p>` : ''}</article>`;
}
function articleCard(a, from, hl = 3) {
  const p = articlePath(a);
  return `<article class="card"><p class="card-meta"><span>${esc(a.kind)}</span><time datetime="${a.date}">${esc(a.dateLabel || trDate(a.date))}</time></p><h${hl}>${ilink(p, esc(a.title), from)}</h${hl}>${a.titleTr ? `<p class="card-sub" lang="tr">${esc(a.titleTr)}</p>` : ''}<p>${esc((a.summaryTr && a.summaryTr[0]) || a.description || '')}</p><p class="card-foot">${esc(a.periodical || a.publisher || 'canvolkandokmeci.com')}</p></article>`;
}
function workCard(p, from, hl = 3, brief = false) {
  return `<article class="card card-work"><p class="card-meta"><span>${esc(p.kind)}</span><span class="status status-${p.status}">${STATUS[p.status]}</span></p><h${hl}>${esc(p.title)}</h${hl}>${p.subtitle ? `<p class="card-sub">${esc(p.subtitle)}</p>` : ''}${(brief ? [] : p.summaryTr).map((s) => `<p>${esc(s)}</p>`).join('')}</article>`;
}
function videoItem(v) {
  return `<li class="vid"><a href="${v.url}" rel="noopener" data-track="video"><time datetime="${v.date}">${trDate(v.date)}</time><strong>${esc(v.title)}</strong><span>${esc(v.platform)}</span></a></li>`;
}
/* İmza çizim: tek evle başlar, bloklara dönüşür; son çizgisi bilinçli olarak açık kalır. Süslemedir (aria-hidden). */
const LINE = `<svg class="line-art" viewBox="0 0 560 660" aria-hidden="true" focusable="false"><g class="la-base"><path class="la-main" pathLength="1" d="M0 640H48V486L118 424L188 486V640H226V300H322V640H350V176H450V640H484V52H548"/><path class="la-floors" pathLength="1" d="M226 368H322M226 436H322M226 504H322M226 572H322M350 244H450M350 312H450M350 380H450M350 448H450M350 516H450M350 584H450"/><path class="la-frame" pathLength="1" d="M484 120H540M484 188H540M484 256H540M484 324H540M484 392H540M484 460H540M484 528H540M484 596H540"/></g><g class="la-home"><path class="la-door" pathLength="1" d="M100 640V570H136V640"/><path class="la-door" pathLength="1" d="M102 512H134V538H102Z"/></g></svg>`;
function storyHtml(from) {
  const st = bio.story;
  return `<div class="story"><div class="story-head"><p class="kicker">Kişisel hikâye</p><h2 id="hikaye">${esc(st.title)}</h2>${LINE}</div><div class="story-body">${st.paragraphs.map((p, i) => `<p${i === 0 ? ' class="story-lead"' : ''}>${esc(p)}</p>`).join('')}<p class="story-sign">Can Volkan Dökmeci</p></div></div>`;
}
function journeyHtml(from, id = 'yolculuk') {
  const tl = bio.timeline;
  return `<div class="journey" data-journey><ol class="journey-rail" role="tablist" aria-label="Yıllar">${tl.map((t, i) => `<li role="presentation"><button type="button" role="tab" id="${id}-tab-${t.year}" aria-controls="${id}-${t.year}" aria-selected="${i === tl.length - 1}" tabindex="${i === tl.length - 1 ? 0 : -1}"><span class="journey-year">${t.year}</span><span class="journey-short">${esc(t.title)}</span></button></li>`).join('')}</ol><div class="journey-panels">${tl.map((t, i) => `<section class="journey-panel" role="tabpanel" id="${id}-${t.year}" aria-labelledby="${id}-tab-${t.year}"><p class="journey-big" aria-hidden="true">${t.year}</p><div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p><p><a href="${href(t.link, from)}">${esc(t.linkText)} →</a></p></div></section>`).join('')}</div></div>`;
}
function factsHtml() {
  return `<dl class="facts">${bio.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl>`;
}
function timeline(list) {
  return `<ol class="timeline">${list.map((t) => `<li><p class="tl-when">${esc(t.period)}</p><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></li>`).join('')}</ol>`;
}
function socialList(from, lang = 'tr') {
  const en = lang === 'en';
  return `<ul class="link-list">${site.social.map((s) => `<li><a href="${s.url}" rel="me noopener" data-track="sosyal"><span>${esc(s.label)}</span><small>${esc((en && s.handleEn) || s.handle)}</small></a></li>`).join('')}${site.profiles.map((s) => `<li><a href="${s.url}" rel="noopener" data-track="profil"><span>${esc((en && s.labelEn) || s.label)}</span><small>${esc(new URL(s.url).hostname.replace('www.', ''))}</small></a></li>`).join('')}</ul>`;
}
function featureHtml(from) {
  return `<div class="feature"><div class="feature-text">${head2('Öne çıkan çalışma', esc(report.title))}<p class="feature-lead">${esc(FEAT.lead)}</p><p class="feature-cta">${ilink(articlePath(report), 'Raporu oku', from, 'btn btn-gold')} ${ext(doiUrl(FEAT.doi), `${FEAT.version} sürümü (Zenodo)`, 'btn btn-ghost')}</p></div><ol class="steps">${FEAT.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
}
function instaHtml(key, from, hl = 3) {
  const a = insta[key];
  const profile = `https://www.instagram.com/${a.handle}/`;
  return `<div class="ig ig-${key}"><div class="ig-head"><img src="${href(`/assets/img/${key}-logo-400.webp`, from)}" width="56" height="56" alt="" loading="lazy"><div><h${hl}>${esc(a.name)}</h${hl}><p>@${esc(a.handle)}</p></div>${ext(profile, 'Instagram’da takip et', 'btn btn-outline')}</div><ul class="ig-list" tabindex="0" aria-label="${esc(a.name)} son gönderiler">${a.posts.map((p) => `<li><a href="${p.url}" rel="noopener" data-track="instagram"><span class="ig-cover">${picture(p.image, '', { sizes: '(min-width: 900px) 22vw, 60vw', from })}<span class="ig-type">${esc(p.type)}</span></span><strong>${esc(p.title)}</strong><time datetime="${p.date}">${trDate(p.date)}</time><span class="sr-only"> (Instagram’da açılır)</span></a></li>`).join('')}</ul></div>`;
}
function bookHtml(from) {
  const b = books[0];
  return `<div class="book-feature"><a class="book-cover" href="${href('/kitaplar/', from)}">${picture('book', `${b.title} kitabının taslak kapağı`, { sizes: '(min-width: 900px) 380px, 64vw', from })}</a><div class="book-text"><p class="kicker">Kitap · ${STATUS[b.status]}</p><h2>${esc(b.title)}</h2><p class="book-sub">${esc(b.subtitle)}</p><p class="byline">${esc(b.coauthors.join(', '))} ve ${esc(site.name)}</p><p>${esc(b.summaryTr[0])}</p><p class="book-cta">${ilink('/kitaplar/', 'Kitabı incele', from, 'btn btn-bordo')}</p><p class="small muted">Görsel taslak kapaktır. Yayın tarihi henüz ilan edilmemiştir.</p></div></div>`;
}
function orgCard(key, from) {
  const o = site.organizations[key];
  const isY = key === 'yakomder';
  return `<article class="org org-${isY ? 'yakom' : 'fiside'}"><div class="org-top"><img src="${href(`/assets/img/${isY ? 'yakom' : 'fiside'}-logo-400.webp`, from)}" width="400" height="${isY ? 383 : 400}" alt="${esc(isY ? 'YAKOMDER logosu' : 'Fi Side logosu')}" loading="lazy"><div><p class="org-date">${isY ? 'Kuruluş' : 'Kuruluş'}: <time datetime="${o.foundingDate}">${trDate(o.foundingDate)}</time></p><h3>${isY ? 'YAKOMDER' : 'Fi Side Tamamlama Yönetimi'}</h3></div></div><p class="org-role">${isY ? 'Yarım Kalan Konut Mağdurları Derneği · Kurucu Başkan' : 'Fi Side Kat İrtifakı Sahipleri İnşaatı Tamamlama Yönetimi · Yönetim Kurulu Başkanı'}</p><p>${isY ? 'Türkiye genelindeki yarım kalan konut projelerinin hak sahiplerini ortak bir çatı altında buluşturmak için kurulan dernek.' : 'İstanbul Esenyurt\'taki 3.296 bağımsız bölümlü Fi Side projesinin hak sahipleri eliyle tamamlanması için kurulan yönetim.'}</p><p class="org-links">${ilink(isY ? '/yakom/' : '/fi-side/', isY ? 'YAKOMDER çalışmaları' : 'Fi Side çalışmaları', from, 'btn btn-outline')} ${ext(o.url, 'Resmî site')}</p></article>`;
}

/* ================= SAYFALAR ================= */

/* --- Ana sayfa --- */
{
  const P = '/';
  const body = `
<section class="hero" data-stage><canvas class="wire" data-wire="hero" aria-hidden="true"></canvas><div class="hero-in">
  <div class="hero-text">
    <p class="kicker">${esc(site.subtitle)}</p>
    <h1 data-depth="name"><span class="ln"><span>Can Volkan</span></span> <span class="ln"><span>Dökmeci</span></span></h1>
    <div class="hero-roles"><ul class="roles">${site.rolesShort.slice(0, 2).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <p class="roles-more">${site.rolesShort.slice(2).map(esc).join(' · ')}</p></div>
    <p class="slogan">${esc(site.slogan)}</p>
    <p class="hero-cta">${ilink('/hakkimda/', 'Biyografi', P, 'btn btn-gold')} ${ilink('/basin-odasi/', 'Basın odası', P, 'btn btn-ghost')}</p>
  </div>
  <figure class="hero-portrait"><div class="hero-photo" data-depth="photo">${picture('portrait', 'Can Volkan Dökmeci portresi', { sizes: '(min-width: 900px) 440px, 48vw', eager: true })}</div><figcaption>${esc(site.location)}</figcaption></figure>
  <span class="cue" aria-hidden="true"></span>
</div></section>
<section class="section facts-band" aria-label="Temel bilgiler"><div class="wrap">${factsHtml()}</div></section>
${sec('section-story', storyHtml(P))}
${sec('section-bio', `${head2('Kısa biyografi', 'Sahada başlayan, kurumsallaşan bir mücadele.', '', 'kisa-biyografi')}<div class="bio-spread"><div class="shot">${picture('office', 'Can Volkan Dökmeci, Fi Side Tamamlama Yönetimi ofisinde', { sizes: '(min-width: 900px) 56vw, 100vw' })}</div><div class="bio-text"><p>${esc(bio.bio50)}</p><p>${ilink('/hakkimda/', 'Ayrıntılı biyografi →', P, 'more')} ${ilink('/ozgecmis/', 'Özgeçmiş ve zaman çizelgesi →', P, 'more')}</p></div></div>`)}
${report ? sec('section-dark section-feature', featureHtml(P)) : ''}
${books.length ? sec('section-book', bookHtml(P)) : ''}
${sec('section-alt', `${head2('Çalışma alanları', 'Odaklandığım konular.')}<ul class="areas">${bio.focusAreas.map((f) => `<li><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('')}</ul>`)}
${sec('section-orgs', `${head2('Fi Side ve YAKOMDER', 'Yerelden ulusala ortak bir çözüm arayışı.')}<div class="orgs">${orgCard('fiside', P)}${orgCard('yakomder', P)}</div>`)}
${sec('', `${head2('Son makaleler', 'Yazılar ve denemeler.')}<div class="articles">${articles.slice(0, 4).map((a) => articleCard(a, P)).join('')}</div><p>${ilink('/makaleler/', 'Tüm makaleler →', P, 'more')}</p>`)}
${sec('section-alt', `${head2('Araştırmalar ve yayınlar', 'Hazırlanan çalışmalar.')}<div class="works">${research.map((p) => workCard(p, P, 3, true)).join('')}</div><p>${ilink('/yayinlar/', 'Tüm yayınlar →', P, 'more')}</p>`)}
${sec('', `${head2('Basında', 'Kamuoyuna yansıyan haberler.')}<div class="press-list">${press.filter((p) => p.type !== 'kurumsal').slice(0, 3).map((p) => pressItem(p, P)).join('')}</div><p>${ilink('/basinda-ben/', 'Tüm basın arşivi →', P, 'more')}</p>`)}
${sec('section-alt section-ig', `${head2('Instagram', 'Son gönderiler.')}${instaHtml('fiside', P)}${instaHtml('yakom', P)}<p>${ilink('/videolar/', 'YAKOM kampanya videoları →', P, 'more')}</p>`)}
${sec('section-dark section-contact', `<div class="split">${`<div>${head2('Basın ve iletişim', 'Röportaj, basın ve iş birliği talepleri.')}<p class="lead-light">Basın, röportaj, akademik çalışma ve kurumsal iş birliği talepleri için e-posta ile ulaşabilirsiniz.</p><p><a class="email" href="mailto:${site.email}">${site.email}</a></p><p>${ilink('/basin-odasi/', 'Basın odası', P, 'btn btn-gold')} ${ilink('/iletisim/', 'İletişim', P, 'btn btn-ghost')}</p></div>`}<div><h2 class="h3-light">Sosyal medya ve profiller</h2>${socialList(P)}</div></div>`)}
`;
  page({ path: P, title: 'Can Volkan Dökmeci | YAKOMDER Kurucu Başkanı ve Fi Side Başkanı', ogTitle: 'Can Volkan Dökmeci', description: 'Can Volkan Dökmeci: YAKOMDER Kurucu Başkanı, Fi Side Yönetim Kurulu Başkanı, operasyon yöneticisi ve yazar. Biyografi, yayınlar, basın.', h1: 'Can Volkan Dökmeci', hero: true, body, pageType: 'ProfilePage', webPageExtra: { mainEntity: { '@id': PERSON_ID } }, withIdentity: true, crumbs: [{ name: 'Ana sayfa', path: '/' }], alternates: [{ lang: 'tr', path: '/' }, { lang: 'en', path: '/en/' }, { lang: 'x-default', path: '/' }], sitemapImages: [{ loc: imgAbs('portrait', 1254), title: 'Can Volkan Dökmeci portresi' }], priority: '1.0', bodyClass: 'home' });
}

/* --- Hakkımda --- */
{
  const P = '/hakkimda/';
  const body = `${sec('', `<div class="page-head"><p class="kicker">Hakkımda</p><h1>Can Volkan Dökmeci kimdir?</h1><p class="lead">${esc(bio.bio50)}</p></div>
<div class="about-grid"><figure class="about-photo">${picture('office', 'Can Volkan Dökmeci, Fi Side Tamamlama Yönetimi ofisinde', { sizes: '(min-width: 900px) 520px, 100vw', from: P })}<figcaption>Fi Side Tamamlama Yönetimi ofisi, Esenyurt</figcaption></figure>
<div class="prose">${bio.bio300.map((p, i) => `<p${i === 0 ? ' class="first"' : ''}>${esc(p)}</p>`).join('')}</div></div>`)}
${sec('section-alt', `${head2('Görevler', 'Güncel görevler')}<ul class="roles-list">${site.roles.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`)}
${sec('', `${head2('Sık sorulan sorular', 'Can Volkan Dökmeci hakkında')}<div class="faq">${bio.faq.map((f) => `<div class="qa"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('')}</div>`)}
${sec('section-alt', `${head2('Profiller', 'Kurumsal biyografiler ve bağlantılar')}${socialList(P)}<p class="small muted">Son güncelleme: <time datetime="${bio.updated}">${trDate(bio.updated)}</time></p>`)}`;
  page({ path: P, title: 'Hakkımda | Can Volkan Dökmeci kimdir? Biyografi', description: 'Can Volkan Dökmeci kimdir? YAKOMDER Kurucu Başkanı ve Fi Side Yönetim Kurulu Başkanı Can Volkan Dökmeci\'nin biyografisi, görevleri ve sık sorulan sorular.', h1: 'Hakkımda', body, pageType: ['AboutPage', 'ProfilePage'], webPageExtra: { mainEntity: { '@id': PERSON_ID } }, withIdentity: true, modified: bio.updated, sitemapImages: [{ loc: abs('/assets/img/office-1400.webp'), title: 'Can Volkan Dökmeci, Fi Side Tamamlama Yönetimi ofisinde' }], priority: '0.9' });
}

/* --- Özgeçmiş --- */
{
  const P = '/ozgecmis/';
  const body = sec('', `<div class="print-only print-head"><p><strong>${esc(site.roles.slice(0, 2).join(' · '))}</strong></p><p>${esc(site.email)} · canvolkandokmeci.com · ORCID 0009-0002-5994-333X</p></div><div class="page-head"><p class="kicker">Özgeçmiş</p><h1>Can Volkan Dökmeci özgeçmişi</h1><p class="lead">Sivil toplum görevleri, profesyonel deneyim ve yayınlar.</p><p class="cv-actions"><a class="btn btn-bordo" href="${href(CV_PDF, P)}" download data-track="indirme">Özgeçmişi indir (PDF)</a> <button class="btn btn-outline" type="button" data-print>Yazdır</button></p></div>
<section class="cv-journey" aria-labelledby="cv-yolculuk"><h2 id="cv-yolculuk" class="sr-only">Zaman çizelgesi</h2>${journeyHtml(P, 'cvyol')}</section>
<div class="cv">
<section aria-labelledby="cv-gorev"><h2 id="cv-gorev">Güncel görevler</h2><ul class="cv-list">
<li><span class="cv-when">2026 –</span><div><h3>Kurucu Başkan</h3><p>Yarım Kalan Konut Mağdurları Derneği (YAKOMDER), İstanbul. Kuruluş: ${trDate(site.organizations.yakomder.foundingDate)}.</p></div></li>
<li><span class="cv-when">2025 –</span><div><h3>Yönetim Kurulu Başkanı</h3><p>Fi Side Kat İrtifakı Sahipleri İnşaatı Tamamlama Yönetimi, Esenyurt. Kuruluş: ${trDate(site.organizations.fiside.foundingDate)}.</p></div></li>
</ul></section>
<section aria-labelledby="cv-is"><h2 id="cv-is">Profesyonel deneyim</h2><ul class="cv-list">${bio.career.slice().reverse().map((c) => `<li><span class="cv-when">${esc(c.period)}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></li>`).join('')}</ul></section>
<section aria-labelledby="cv-yayin"><h2 id="cv-yayin">Yayınlar</h2><ul class="cv-list">${articles.map((a) => `<li><span class="cv-when">${esc(a.dateLabel || trDate(a.date))}</span><div><h3>${ilink(articlePath(a), esc(a.title), P)}</h3><p>${esc(a.kind)} · ${esc(a.periodical ? `${a.periodical}, Cilt ${a.volume}, Sayı ${a.issue}, s. ${a.pages}` : a.publisher)}</p></div></li>`).join('')}</ul></section>
${report ? `<section aria-labelledby="cv-rapor"><h2 id="cv-rapor">Politika raporu</h2><ul class="cv-list"><li><span class="cv-when">Aralık 2026</span><div><h3>${ilink(articlePath(report), esc(report.title), P)}</h3><p>Sürüm ${FEAT.version} · Zenodo · ${ext(doiUrl(FEAT.doi), `DOI: ${FEAT.doi}`)}</p></div></li></ul></section>` : ''}
<section aria-labelledby="cv-calisma"><h2 id="cv-calisma">Hazırlanan çalışmalar</h2><ul class="cv-list">${[...books, ...research].map((p) => `<li><span class="cv-when">${esc(p.dateLabel)}</span><div><h3>${esc(p.title)}</h3><p>${esc(p.kind)} · ${STATUS[p.status]}</p></div></li>`).join('')}</ul></section>
<section aria-labelledby="cv-alan"><h2 id="cv-alan">Uzmanlık alanları</h2><ul class="chips">${site.knowsAbout.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></section>
<section aria-labelledby="cv-akademik"><h2 id="cv-akademik">Akademik kimlik</h2><ul class="cv-list"><li><span class="cv-when">ORCID</span><div><p>${ext(site.academic.orcid, '0009-0002-5994-333X')}</p></div></li>${site.academic.researchgate ? `<li><span class="cv-when">ResearchGate</span><div><p>${ext(site.academic.researchgate, 'Profil')}</p></div></li>` : ''}${site.academic.googleScholar ? `<li><span class="cv-when">Google Scholar</span><div><p>${ext(site.academic.googleScholar, 'Profil')}</p></div></li>` : ''}${site.academic.dergipark ? `<li><span class="cv-when">DergiPark</span><div><p>${ext(site.academic.dergipark, 'Profil')}</p></div></li>` : ''}</ul></section>
<section aria-labelledby="cv-dil"><h2 id="cv-dil">Diller</h2><p>Türkçe, İngilizce</p></section>
</div>`);
  page({ path: P, title: 'Özgeçmiş | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci özgeçmişi: YAKOMDER ve Fi Side görevleri, 2006\'dan bu yana operasyon ve lojistik yönetimi deneyimi, yayınlar ve uzmanlık alanları.', h1: 'Özgeçmiş', body, pageType: 'ProfilePage', webPageExtra: { mainEntity: { '@id': PERSON_ID } }, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Hakkımda', path: '/hakkimda/' }, { name: 'Özgeçmiş', path: P }], modified: bio.updated, priority: '0.8' });
}

/* --- Çalışmalarım --- */
{
  const P = '/calismalarim/';
  const tiles = [['/sivil-toplum/', 'Sivil toplum', 'Hak sahiplerinin örgütlenmesi ve kamu kurumlarıyla diyalog.'], ['/fi-side/', 'Fi Side', '3.296 bağımsız bölümlü projenin hak sahipleri eliyle tamamlanması.'], ['/yakom/', 'YAKOMDER', 'Türkiye genelinde yarım kalan konut projeleri için ortak çatı.'], ['/yayinlar/', 'Yayınlar', 'Makaleler, kitap ve araştırma çalışmaları.']];
  const body = sec('', `<div class="page-head"><p class="kicker">Çalışmalarım</p><h1>Çalışmalarım</h1><p class="lead">Yönetim deneyimini, kurumsal iş birliğini ve belgeye dayalı araştırmayı konut mağdurlarının sorunlarına çözüm üretmek için bir araya getiren çalışmalar.</p></div><ul class="tiles">${tiles.map(([p, t, d]) => `<li><a href="${href(p, P)}"><h2>${t}</h2><p>${d}</p><span aria-hidden="true">→</span></a></li>`).join('')}</ul><div class="principles"><div><h2>Şeffaflık</h2><p>Belgelere dayalı, anlaşılabilir süreçler.</p></div><div><h2>Ortak akıl</h2><p>Hak sahipleri, uzmanlar ve kurumlar arasında iş birliği.</p></div><div><h2>Uygulanabilir çözümler</h2><p>Hukuki, teknik ve mali gerçekleri birlikte değerlendirmek.</p></div></div>`);
  page({ path: P, title: 'Çalışmalarım | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin sivil toplum, Fi Side, YAKOMDER ve yayın çalışmaları: yarım kalan konut projelerinde hak sahiplerinin örgütlenmesi ve çözüm modelleri.', h1: 'Çalışmalarım', body, pageType: 'CollectionPage', priority: '0.8' });
}

/* --- Sivil toplum --- */
{
  const P = '/sivil-toplum/';
  const body = `${sec('', `<div class="page-head"><p class="kicker">Sivil toplum</p><h1>Sivil toplum çalışmaları</h1><p class="lead">Yarım kalan konut projelerinde bireysel hak arayışını, hak sahiplerinin ortak iradesini temsil eden kurumsal bir yapıya dönüştürme çabası.</p></div>
<div class="prose cols-2"><p>Can Volkan Dökmeci'nin sivil toplum çalışmaları, kendi de hak sahibi olduğu Fi Side projesinde başladı. 2023'te teslim edilmeyen konutlara ilişkin talepler basın aracılığıyla kamuoyuna taşındı; 14 Şubat 2025'te hak sahipleri Fi Side Kat İrtifakı Sahipleri İnşaatı Tamamlama Yönetimi'ni kurdu.</p><p>Fi Side'da edinilen deneyim, sorunun tek bir projeye özgü olmadığını gösterdi. Bu nedenle 6 Kasım 2026'da Türkiye genelindeki hak sahiplerini buluşturmak amacıyla Yarım Kalan Konut Mağdurları Derneği (YAKOMDER) kuruldu.</p></div>`)}
${sec('section-alt', `${head2('Yaklaşım', 'Çalışma ilkeleri')}<ul class="areas"><li><h3>Örgütlü hak sahipliği</h3><p>Dağınık bireysel taleplerin genel kurul ve yönetim kararlarıyla temsil edilmesi.</p></li><li><h3>Belgeye dayalı karar</h3><p>Ruhsat, teknik rapor ve hukuki süreçlerin resmî belgeler üzerinden değerlendirilmesi.</p></li><li><h3>Kurumlarla diyalog</h3><p>Belediye ve ilgili kamu kurumlarıyla çözüm odaklı görüşmeler.</p></li><li><h3>Düzenli bilgilendirme</h3><p>Maliklere doğrulanabilir bilgilerle süreç hakkında düzenli bilgi verilmesi.</p></li></ul>`)}
${sec('', `${head2('Zaman çizelgesi', 'Sivil toplum çalışmalarında önemli tarihler')}${timeline(bio.civic)}<p class="small muted">Kurumsal duyurular: ${press.filter((p) => p.type === 'kurumsal').map((p) => `<a href="${p.url}" rel="noopener" data-track="basin">${esc(p.title)}</a> (${trDate(p.date)})`).join('; ')}.</p>`)}
${sec('section-alt', `<div class="orgs">${orgCard('fiside', P)}${orgCard('yakomder', P)}</div>`)}`;
  page({ path: P, title: 'Sivil Toplum Çalışmaları | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin sivil toplum çalışmaları: Fi Side hak sahiplerinin örgütlenmesinden YAKOMDER\'e, yarım kalan konutlarda kurumsal temsil.', h1: 'Sivil toplum', body, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Çalışmalarım', path: '/calismalarim/' }, { name: 'Sivil toplum', path: P }], priority: '0.8' });
}

/* --- Fi Side --- */
{
  const P = '/fi-side/';
  const fsPress = press.filter((p) => p.category === 'Fi Side' || p.category === 'Hak sahipliği');
  const body = `${sec('', `<div class="page-head"><p class="kicker">Fi Side</p><h1>Fi Side Tamamlama Yönetimi</h1><p class="lead">İstanbul Esenyurt'taki 3.296 bağımsız bölümlü Fi Side projesinin hak sahipleri eliyle tamamlanması için yürütülen çalışmalar.</p></div>
<div class="split"><div class="prose"><h2>Proje</h2><p>Fi Side, Esenyurt'ta 2009'da satışa çıkan ve 2012'de teslim edilmesi planlanan bir konut projesidir. Yaşanan idari, hukuki ve mali süreçler nedeniyle proje yıllardır tamamlanamamıştır. Basına yansıyan bilgilere göre inşaat seviyesi zaman içinde gerilemiş, hak sahipleri konutlarını teslim alamamıştır.</p><h2>Yönetim</h2><p>Hak sahipleri, projeyi kendi irade ve finansmanlarıyla tamamlamak amacıyla 14 Şubat 2025'te Fi Side Kat İrtifakı Sahipleri İnşaatı Tamamlama Yönetimi'ni kurdu. Can Volkan Dökmeci yönetimin Yönetim Kurulu Başkanıdır.</p><h2>Görev alanları</h2><ul><li>Ruhsat ve imar süreçlerinin takibi</li><li>İflas ve hukuki süreçlerin izlenmesi</li><li>Kamu kurumlarıyla çözüm odaklı görüşmeler</li><li>Teknik çalışmaların yürütülmesi</li><li>Malik bilgilendirmesi ve şeffaf yönetim</li></ul></div>
<aside class="side-box"><h2>Temel bilgiler</h2><dl class="kv"><div><dt>Konum</dt><dd>Esenyurt, İstanbul</dd></div><div><dt>Proje büyüklüğü</dt><dd>3.296 bağımsız bölüm</dd></div><div><dt>Satış</dt><dd>2009</dd></div><div><dt>Planlanan teslim</dt><dd>2012</dd></div><div><dt>Tamamlama yönetimi</dt><dd>14 Şubat 2025</dd></div><div><dt>Görev</dt><dd>Yönetim Kurulu Başkanı</dd></div></dl><p>${ext('https://fisideyonetim.com.tr/', 'Fi Side haber portalı')}<br>${ext('https://www.fiside.org/', 'Fi Side Malikleri Platformu')}</p></aside></div>`)}
${sec('section-ig', instaHtml('fiside', P, 2))}
${sec('section-alt', `${head2('Basında Fi Side', 'Projeye ilişkin haberler')}<div class="press-list">${fsPress.map((p) => pressItem(p, P)).join('')}</div>`)}
${sec('', `${head2('İlgili yazı', 'Köşe yazısı')}<div class="articles">${articles.filter((a) => (a.keywords || []).includes('Fi Side')).map((a) => articleCard(a, P)).join('')}</div>`)}`;
  page({ path: P, title: 'Fi Side Tamamlama Yönetimi | Can Volkan Dökmeci', description: 'Fi Side Yönetim Kurulu Başkanı Can Volkan Dökmeci: Esenyurt\'taki 3.296 bağımsız bölümlü projenin tamamlanma çalışmaları.', h1: 'Fi Side', emblem: 'fiside', body, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Çalışmalarım', path: '/calismalarim/' }, { name: 'Fi Side', path: P }], webPageExtra: { mentions: { '@id': ORG.fiside } }, ld: orgsLd().slice(1), priority: '0.8' });
}

/* --- YAKOMDER --- */
{
  const P = '/yakom/';
  const y = site.organizations.yakomder;
  const body = `${sec('', `<div class="page-head"><p class="kicker">YAKOMDER</p><h1>Yarım Kalan Konut Mağdurları Derneği</h1><p class="lead">Türkiye genelindeki yarım kalan konut projelerinin hak sahiplerini ortak bir çatı altında buluşturan dernek. Can Volkan Dökmeci derneğin Kurucu Başkanıdır.</p></div>
<div class="split"><div class="prose"><h2>Amaç</h2><p>YAKOMDER; yarım kalan konut projelerini görünür kılmayı, gerçek hak sahiplerini proje bazında bir araya getirmeyi, bilgi ve deneyim paylaşımını kolaylaştırmayı ve ortak sorunları kamuoyuna taşımayı amaçlar.</p><h2>Çalışmalar</h2><ul><li>Yarım kalan konut projelerinin kayıt altına alınması ve görünür kılınması</li><li>Hak sahipleri arasında dayanışma ve örgütlenme</li><li>Kamu politikası ve çözüm modeli çalışmaları</li><li>Bilgilendirici rehberler ve farkındalık içerikleri</li></ul><h2>Fi Side'dan YAKOMDER'e</h2><p>Dernek, Fi Side'da edinilen örgütlenme ve çözüm deneyimini Türkiye ölçeğine taşımak amacıyla kuruldu.</p></div>
<aside class="side-box"><h2>Kurumsal bilgiler</h2><dl class="kv"><div><dt>Tam adı</dt><dd>${esc(y.name)}</dd></div><div><dt>Kısa adı</dt><dd>YAKOMDER / YAKOM</dd></div><div><dt>Kuruluş</dt><dd>${trDate(y.foundingDate)}</dd></div><div><dt>Merkez</dt><dd>${esc(y.location)}</dd></div><div><dt>Kayıt</dt><dd>${esc(y.registry)}</dd></div><div><dt>Görev</dt><dd>Kurucu Başkan</dd></div></dl><p>${ext(y.url, 'yakom.org.tr')}<br>${ext('https://estk.org/kutuk/yarim-kalan-konut-magdurlari-dernegi', 'eSTK dernek kaydı')}<br>${ext('https://yakom.org.tr/can-volkan-dokmeci', 'YAKOM kurucu biyografisi')}</p></aside></div>`)}
${sec('section-ig', instaHtml('yakom', P, 2))}
${sec('section-alt', `${head2('Kampanyalar', 'YAKOM Türkiye videoları')}<ul class="vids">${media.videos.map(videoItem).join('')}</ul>`)}`;
  page({ path: P, title: 'YAKOMDER Kurucu Başkanı | Can Volkan Dökmeci', description: 'Yarım Kalan Konut Mağdurları Derneği (YAKOMDER) Kurucu Başkanı Can Volkan Dökmeci. Derneğin amacı, çalışmaları, kuruluş tarihi (6 Kasım 2026) ve kayıt bilgileri.', h1: 'YAKOMDER', emblem: 'yakom', body, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Çalışmalarım', path: '/calismalarim/' }, { name: 'YAKOMDER', path: P }], webPageExtra: { mentions: { '@id': ORG.yakomder } }, ld: orgsLd().slice(0, 1), priority: '0.8' });
}

/* --- Yayınlar (merkez) --- */
{
  const P = '/yayinlar/';
  const body = `${sec('', `<div class="page-head"><p class="kicker">Yayınlar</p><h1>Yazılar ve yayınlar</h1><p class="lead">Konut politikaları, yarım kalan inşaatlar, yönetişim ve uluslararası ilişkiler üzerine yayımlanmış yazılar ile hazırlanan çalışmalar.</p></div>
<h2 class="h-sub">Yayımlanmış yazılar</h2><div class="articles">${articles.map((a) => articleCard(a, P)).join('')}</div>${opinions.length ? `<h2 class="h-sub">Görüş ve analizler</h2><div class="articles">${opinions.map((a) => articleCard(a, P)).join('')}</div>` : ''}${proposals.length ? `<h2 class="h-sub">Çözüm önerileri</h2><div class="articles">${proposals.map((a) => articleCard(a, P)).join('')}</div>` : ''}
<h2 class="h-sub">Kitap</h2><div class="works">${books.map((p) => workCard(p, P)).join('')}</div>
<h2 class="h-sub">Araştırmalar</h2><div class="works">${research.map((p) => workCard(p, P)).join('')}</div>
<div class="side-box"><h2>Akademik profiller</h2><p>${ext(site.academic.orcid, 'ORCID: 0009-0002-5994-333X')}</p>${site.academic.googleScholar ? `<p>${ext(site.academic.googleScholar, 'Google Scholar')}</p>` : ''}${site.academic.dergipark ? `<p>${ext(site.academic.dergipark, 'DergiPark')}</p>` : ''}</div>`)}`;
  page({ path: P, title: 'Yayınlar | Can Volkan Dökmeci makaleleri, kitap ve araştırmalar', description: 'Can Volkan Dökmeci\'nin yayımlanmış makaleleri, VERITAS dergisindeki denemesi, görüş yazıları, hazırlanan kitap ve araştırma çalışmaları.', h1: 'Yayınlar', body, pageType: 'CollectionPage', webPageExtra: { mainEntity: itemList(articles.map((a) => ({ url: abs(articlePath(a)), name: a.title }))) }, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: P }], priority: '0.8' });
}

/* --- Makaleler --- */
{
  const P = '/makaleler/';
  const body = sec('', `<div class="page-head"><p class="kicker">Makaleler</p><h1>Can Volkan Dökmeci makaleleri</h1><p class="lead">Yayımlanmış yazılar ve denemeler; en yeniden eskiye.</p></div><div class="articles">${articles.map((a) => articleCard(a, P, 2)).join('')}</div>`);
  page({ path: P, title: 'Makaleler | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin yayımlanmış makaleleri ve yazıları: yarım kalan konut projeleri, şeffaf yönetim ve Türkiye-Azerbaycan enerji ilişkileri.', h1: 'Makaleler', body, pageType: 'CollectionPage', webPageExtra: { mainEntity: itemList(articles.map((a) => ({ url: abs(articlePath(a)), name: a.title }))) }, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: '/yayinlar/' }, { name: 'Makaleler', path: P }], index: articles.length >= 1, priority: '0.8' });
}
/* --- Makale ayrıntı sayfaları --- */
for (const a of allArticles.filter((x, i, arr) => arr.findIndex((y) => articlePath(y) === articlePath(x)) === i)) {
  const P = articlePath(a);
  const isScholarly = !!a.periodical;
  const citation = isScholarly ? `Dokmeci, C. V. (${a.date.slice(0, 4)}). ${a.title}. <em>${esc(a.periodical)}</em>, ${a.volume}(${a.issue}), ${a.pages}. ISSN ${a.issn}.` : `Dökmeci, C. V. (${trDate(a.date)}). ${esc(a.title)}. ${esc(a.publisher)}.`;
  const fullText = a.fullText ? md(fs.readFileSync(path.join(ROOT, a.fullText), 'utf8')) : '';
  const articleLd = a.hosted
    ? { '@type': a.doi ? 'Report' : 'BlogPosting', ...(a.doi ? { sameAs: doiUrl(a.doi) } : {}), '@id': `${abs(P)}#article`, headline: a.title, description: a.description, datePublished: a.date, dateModified: a.updated || a.date, author: { '@id': PERSON_ID }, publisher: { '@id': PERSON_ID }, mainEntityOfPage: abs(P), inLanguage: a.lang === 'en' ? 'en' : 'tr-TR', ...(a.image ? { image: abs(a.image) } : { image: { '@id': `${URL_}/#portrait` } }), keywords: a.tags }
    : { '@type': isScholarly ? 'ScholarlyArticle' : 'Article', '@id': `${abs(P)}#article`, headline: a.title, ...(a.titleTr ? { alternativeHeadline: a.titleTr } : {}), description: (a.summaryTr || [])[0], datePublished: a.date, author: { '@id': PERSON_ID }, inLanguage: a.lang === 'en' ? 'en' : 'tr-TR', url: a.url, sameAs: a.url, keywords: a.keywords, image: { '@id': `${URL_}/#portrait` },
      ...(isScholarly ? { pagination: a.pages, isPartOf: { '@type': 'PublicationIssue', issueNumber: a.issue, datePublished: '2024-07', isPartOf: { '@type': ['PublicationVolume', 'Periodical'], name: a.periodical, volumeNumber: a.volume, issn: a.issn, publisher: { '@type': 'Organization', name: a.publisher } } } } : { publisher: { '@type': 'Organization', name: a.publisher } }) };
  const body = a.hosted
    ? sec('', `<article class="article"><header class="page-head"><p class="kicker">${esc(a.kind)}</p><h1>${esc(a.title)}</h1><p class="lead">${esc(a.description)}</p><p class="byline">${ilink('/hakkimda/', esc(site.name), P)} · <time datetime="${a.date}">${trDate(a.date)}</time>${a.updated ? ` · Güncelleme: <time datetime="${a.updated}">${trDate(a.updated)}</time>` : ''}</p></header><div class="prose article-body">${a.html}</div>${a.doi ? `<aside class="side-box"><h2>Kaynak gösterimi</h2><p class="cite">Dökmeci, C. V. (${FEAT.versionDate.slice(0, 4)}). ${esc(a.title)} (Sürüm ${FEAT.version}). Zenodo. <a href="${doiUrl(a.doi)}" rel="noopener">${doiUrl(a.doi)}</a></p>${a.en ? `<p>${`<a href="${href(a.en, P)}" hreflang="en" lang="en">English summary</a>`}</p>` : ''}</aside>` : ''}</article>`)
    : sec('', `<article class="article"><header class="page-head"><p class="kicker">${esc(a.kind)}${isScholarly ? ' · İngilizce' : ''}</p><h1${a.lang === 'en' ? ' lang="en"' : ''}>${esc(a.title)}</h1>${a.titleTr ? `<p class="lead">${esc(a.titleTr)}</p>` : ''}<p class="byline">Yazar: ${ilink('/hakkimda/', esc(site.name), P)}${a.authorAs !== site.name ? ` (yayında: ${esc(a.authorAs)})` : ''} · <time datetime="${a.date}">${esc(a.dateLabel)}</time> · ${esc(a.periodical || a.publisher)}</p></header>
<div class="split"><div class="prose">${fullText ? `<p class="first">${esc(a.spot || '')}</p>${fullText}<p class="small muted">Bu yazı ilk olarak ${trDate(a.date)} tarihinde ${esc(a.publisher)}’nda yayımlanmıştır.</p>` : `<h2>Türkçe özet</h2>${a.summaryTr.map((s) => `<p>${esc(s)}</p>`).join('')}${a.summaryEn ? `<h2 lang="en">Abstract (English)</h2>${a.summaryEn.map((s) => `<p lang="en">${esc(s)}</p>`).join('')}` : ''}`}<p>${ext(a.url, fullText ? 'Orijinal yayını aç' : 'Tam metni orijinal yayında oku', 'btn btn-bordo')}</p></div>
<aside class="side-box"><h2>Yayın bilgisi</h2><dl class="kv">${isScholarly ? `<div><dt>Dergi</dt><dd>${esc(a.periodical)}</dd></div><div><dt>Yayıncı</dt><dd>${esc(a.publisher)}</dd></div><div><dt>Cilt / Sayı</dt><dd>${a.volume} / ${a.issue}</dd></div><div><dt>Sayfa</dt><dd>${a.pages}</dd></div><div><dt>ISSN</dt><dd>${a.issn}</dd></div><div><dt>Tarih</dt><dd>${esc(a.dateLabel)}</dd></div><div><dt>Tür</dt><dd>${esc(a.kind)}</dd></div>` : `<div><dt>Yayın</dt><dd>${esc(a.publisher)}</dd></div><div><dt>Tarih</dt><dd>${esc(a.dateLabel)}</dd></div><div><dt>Tür</dt><dd>${esc(a.kind)}</dd></div>`}</dl><h3>Kaynak gösterimi</h3><p class="cite">${citation}</p></aside></div></article>`);
  page({ path: P, title: (a.titleTr || a.title).length > 50 ? (a.titleTr || a.title) : `${a.titleTr || a.title} | Can Volkan Dökmeci`, description: a.description || `${a.kind}: ${(a.summaryTr || [''])[0]}`.slice(0, 158), h1: a.title, body, ogType: 'article', light: true, webPageExtra: { mainEntity: { '@id': `${abs(P)}#article` } }, ld: [articleLd], ...(a.en ? { alternates: [{ lang: 'tr', path: P }, { lang: 'en', path: a.en }] } : {}), crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: '/yayinlar/' }, { name: SECTION_LABEL[a.section], path: `/${a.section}/` }, { name: a.titleTr || a.title, path: P }], modified: a.updated || a.date, priority: '0.7' });
}

/* --- Kitaplar --- */
{
  const P = '/kitaplar/';
  const b = books[0];
  const body = sec('', `<div class="page-head"><p class="kicker">Kitaplar</p><h1>Kitap çalışmaları</h1><p class="lead">Yarım kalan konut projelerinde hak sahiplerine yönelik kitap çalışmaları.</p></div>${books.map((bk) => `<article class="book"><figure>${picture('book', `${bk.title} kitabının taslak kapağı`, { sizes: '(min-width: 900px) 300px, 60vw', from: P })}<figcaption>Taslak kapak</figcaption></figure><div><p class="card-meta"><span>${esc(bk.kind)}</span><span class="status status-${bk.status}">${STATUS[bk.status]}</span></p><h2>${esc(bk.title)}</h2><p class="card-sub">${esc(bk.subtitle)}</p><p class="byline">Yazarlar: ${esc(bk.coauthors.join(', '))} ve ${esc(site.name)}</p>${bk.summaryTr.map((s) => `<p>${esc(s)}</p>`).join('')}</div></article>`).join('')}`);
  page({ path: P, title: 'Kitaplar | Can Volkan Dökmeci — Yarım Kalan İnşaatlar', description: 'Can Volkan Dökmeci ve Av. Gürhan Gülsevin\'in hazırladığı “Yarım Kalan İnşaatlar” hak sahipleri rehberi kitap çalışması ve güncel yayın durumu.', h1: 'Kitaplar', body, pageType: 'CollectionPage', ld: [{ '@type': 'Book', '@id': `${abs(P)}#${b.slug}`, name: b.title, alternativeHeadline: b.subtitle, author: [{ '@id': PERSON_ID }, { '@type': 'Person', name: 'Gürhan Gülsevin', honorificPrefix: 'Av.' }], inLanguage: 'tr-TR', creativeWorkStatus: 'Hazırlık aşamasında', numberOfPages: 215, description: b.summaryTr[0], image: abs('/assets/img/book-600.webp') }], crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: '/yayinlar/' }, { name: 'Kitaplar', path: P }], index: books.length >= 1, sitemapImages: [{ loc: abs('/assets/img/book-600.webp'), title: `${b.title} taslak kapak` }], priority: '0.6' });
}

/* --- Araştırmalar --- */
{
  const P = '/arastirmalar/';
  const body = sec('', `<div class="page-head"><p class="kicker">Araştırmalar</p><h1>Araştırma çalışmaları</h1><p class="lead">Yarım kalan konut projelerine ilişkin araştırma çalışmaları.</p></div><div class="works">${research.map((p) => workCard(p, P, 2)).join('')}</div>`);
  page({ path: P, title: 'Araştırmalar | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin yarım kalan konut projeleri üzerine karşılaştırmalı ve kamu politikası odaklı araştırma çalışmaları ve güncel durumları.', h1: 'Araştırmalar', body, pageType: 'CollectionPage', crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: '/yayinlar/' }, { name: 'Araştırmalar', path: P }], index: research.length >= TH, priority: '0.6' });
}

/* --- Basında --- */
{
  const P = '/basinda-ben/';
  const news = press.filter((p) => p.type !== 'kurumsal');
  const years = [...new Set(news.map((p) => p.date.slice(0, 4)))];
  const body = sec('', `<div class="page-head"><p class="kicker">Basında</p><h1>Basında Can Volkan Dökmeci</h1><p class="lead">Can Volkan Dökmeci'nin yer aldığı haber ve röportajlar. Haber metinleri ilgili yayın kuruluşlarına aittir.</p></div>
${years.map((y) => `<section aria-labelledby="y${y}"><h2 id="y${y}" class="h-year">${y}</h2><div class="press-list">${news.filter((p) => p.date.startsWith(y)).map((p) => pressItem(p, P)).join('')}</div></section>`).join('')}
<section aria-labelledby="kurumsal"><h2 id="kurumsal" class="h-year">Kurumsal duyurular</h2><div class="press-list">${press.filter((p) => p.type === 'kurumsal').map((p) => pressItem(p, P)).join('')}</div></section>
<p class="small">Daha geniş Fi Side basın arşivi: ${ext('https://www.fiside.org/basinda.html', 'fiside.org/basinda')}</p>`);
  page({ path: P, title: 'Basında Can Volkan Dökmeci | Haberler ve röportajlar', description: 'Can Volkan Dökmeci haberleri: Cumhuriyet, Milliyet, Sözcü, Ekovitrin, Mynet (DHA) ve Galaksi Türk\'teki haber ve röportajlar; doğrulanmış arşiv.', h1: 'Basında', body, pageType: 'CollectionPage', webPageExtra: { mainEntity: itemList(news.map((p) => ({ url: p.url, name: `${p.outlet}: ${p.title}` }))) }, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basında', path: P }], modified: press[0].date > BUILD_DATE ? BUILD_DATE : BUILD_DATE, priority: '0.8' });
}

/* --- Röportajlar --- */
{
  const P = '/roportajlar/';
  const body = sec('', `<div class="page-head"><p class="kicker">Röportajlar</p><h1>Röportajlar</h1><p class="lead">Can Volkan Dökmeci ile yapılan röportajlar.</p></div><div class="press-list">${interviews.map((p) => pressItem(p, P, 2)).join('')}</div><p>${ilink('/basinda-ben/', 'Tüm basın arşivi →', P, 'more')}</p>`);
  page({ path: P, title: 'Röportajlar | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci ile yapılan röportajlar: Fi Side tamamlama süreci, finansman modeli ve şeffaf yönetim üzerine.', h1: 'Röportajlar', body, pageType: 'CollectionPage', crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basında', path: '/basinda-ben/' }, { name: 'Röportajlar', path: P }], index: interviews.length >= TH });
}

/* --- Konuşmalar --- */
{
  const P = '/konusmalar/';
  const body = sec('', `<div class="page-head"><p class="kicker">Konuşmalar</p><h1>Konuşmalar ve paneller</h1><p class="lead">Konferans, panel ve kamuya açık konuşmalar bu sayfada yayımlanacaktır.</p></div>${media.talks.length ? `<ul class="vids">${media.talks.map(videoItem).join('')}</ul>` : `<p>Henüz yayımlanmış bir konuşma kaydı bulunmuyor. Konuşma ve panel davetleri için ${ilink('/basin-odasi/', 'Basın Odası', P)} sayfasındaki konuşma konularına göz atabilirsiniz.</p>`}`);
  page({ path: P, title: 'Konuşmalar | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin konferans, panel ve kamuya açık konuşmaları ile konuşma davetleri için konu başlıkları.', h1: 'Konuşmalar', body, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basında', path: '/basinda-ben/' }, { name: 'Konuşmalar', path: P }], index: media.talks.length >= TH });
}

/* --- Videolar --- */
{
  const P = '/videolar/';
  const body = sec('', `<div class="page-head"><p class="kicker">Videolar</p><h1>Videolar</h1><p class="lead">YAKOM Türkiye'nin yarım kalan konut projelerine dikkat çeken kampanya videoları. Videolar Instagram'da açılır.</p></div><ul class="vids vids-wide">${media.videos.map(videoItem).join('')}</ul><div class="thumbs">${media.videos.filter((v) => v.image).map((v) => `<figure>${picture(v.image, v.title, { sizes: '(min-width: 900px) 360px, 90vw', from: P })}<figcaption>${esc(v.title)} · ${trDate(v.date)}</figcaption></figure>`).join('')}</div>`);
  page({ path: P, title: 'Videolar | Can Volkan Dökmeci ve YAKOM kampanyaları', description: 'YAKOM Türkiye\'nin yarım kalan konut projelerine dikkat çeken kampanya videoları: İstanbul, Bursa ve İzmir\'den “iğne” serisi ve çözüm masası çağrısı.', h1: 'Videolar', body, pageType: 'CollectionPage', webPageExtra: { mainEntity: itemList(media.videos.map((v) => ({ url: v.url, name: v.title }))) }, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basında', path: '/basinda-ben/' }, { name: 'Videolar', path: P }], index: media.videos.length >= TH, priority: '0.6' });
}

/* --- Galeri --- */
{
  const P = '/galeri/';
  const body = sec('', `<div class="page-head"><p class="kicker">Galeri</p><h1>Fotoğraf galerisi</h1><p class="lead">Gerçek fotoğraflar ve kampanya görselleri.</p></div><div class="gallery" data-gallery>${media.gallery.map((g) => `<figure>${picture(g.image, g.caption, { sizes: '(min-width: 900px) 33vw, 90vw', from: P })}<figcaption>${esc(g.caption)}</figcaption></figure>`).join('')}</div>`);
  page({ path: P, title: 'Galeri | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin fotoğrafları ve Fi Side, YAKOM kampanya görselleri.', h1: 'Galeri', body, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basında', path: '/basinda-ben/' }, { name: 'Galeri', path: P }], index: media.gallery.length >= GTH });
}

/* --- Basın odası --- */
{
  const P = '/basin-odasi/';
  const copyBtn = (id) => `<button class="copy" type="button" data-copy-target="${id}">Metni kopyala</button>`;
  const body = `${sec('', `<div class="page-head"><p class="kicker">Basın odası</p><h1>Basın odası</h1><p class="lead">Gazeteciler, editörler ve etkinlik düzenleyicileri için biyografi metinleri, portreler, konuşma konuları ve iletişim bilgileri.</p></div>
<div class="press-room">
<section aria-labelledby="b50"><h2 id="b50">Kısa biyografi (yaklaşık 50 kelime)</h2><div class="bio-box" id="bio-50"><p>${esc(bio.bio50)}</p></div>${copyBtn('bio-50')}</section>
<section aria-labelledby="b150"><h2 id="b150">Orta biyografi (yaklaşık 150 kelime)</h2><div class="bio-box" id="bio-150"><p>${esc(bio.bio150)}</p></div>${copyBtn('bio-150')}</section>
<section aria-labelledby="b300"><h2 id="b300">Uzun biyografi (yaklaşık 300 kelime)</h2><div class="bio-box" id="bio-300">${bio.bio300.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${copyBtn('bio-300')}</section>
<section aria-labelledby="ben" lang="en"><h2 id="ben">English biography</h2><div class="bio-box" id="bio-en">${bio.bioEn.map((p) => `<p>${esc(p)}</p>`).join('')}</div><button class="copy" type="button" data-copy-target="bio-en">Copy text</button></section>
</div>`)}
${sec('section-alt', `${head2('Portreler', 'Yayında kullanılabilir gerçek portreler')}<div class="portraits"><figure>${picture('portrait', 'Can Volkan Dökmeci portresi', { sizes: '(min-width: 900px) 320px, 80vw', from: P })}<figcaption>Portre · 1254 × 1254 piksel<br><a href="${href('/assets/img/portrait-1254.jpg', P)}" download>JPEG indir</a> · <a href="${href('/assets/img/portrait-1254.webp', P)}" download>WebP indir</a></figcaption></figure><figure>${picture('office', 'Can Volkan Dökmeci, Fi Side Tamamlama Yönetimi ofisinde', { sizes: '(min-width: 900px) 420px, 90vw', from: P })}<figcaption>Ofis fotoğrafı · 1400 × 1050 piksel<br><a href="${href('/assets/img/office-1400.webp', P)}" download>WebP indir</a></figcaption></figure></div><p class="small muted">Fotoğraflar haber ve tanıtım amacıyla, “Can Volkan Dökmeci” adı belirtilerek kullanılabilir. Baskı için daha yüksek çözünürlüklü dosyalar e-posta ile talep edilebilir.</p>`)}
${sec('', `<div class="split"><div>${head2('Konuşma konuları', 'Panel ve röportaj başlıkları')}<ul class="topic-list">${bio.speakingTopics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div><div>${head2('Dijital basın kiti', 'İndirilebilir içerikler', '', 'basin-kiti')}<p><a class="btn btn-bordo" href="${href(PRESS_ZIP, P)}" download data-track="indirme">Basın kitini indir (ZIP)</a></p><ul class="link-list link-list-light"><li><a href="${href(CV_PDF, P)}" download data-track="indirme"><span>Özgeçmiş</span><small>PDF</small></a></li><li><a href="${href('/basin-odasi/biyografi.txt', P)}" download><span>Biyografiler (düz metin)</span><small>TXT</small></a></li><li><a href="${href('/assets/img/portrait-1254.jpg', P)}" download><span>Portre</span><small>JPEG</small></a></li><li><a href="${href('/assets/img/og-image.jpg', P)}" download><span>Tanıtım görseli 1200 × 630</span><small>JPEG</small></a></li><li><a href="${href('/assets/img/cvd.png', P)}" download><span>CVD monogramı</span><small>PNG</small></a></li></ul></div></div>`)}
${sec('section-alt', `<div class="split"><div>${head2('Yayınlar ve basın', 'Hızlı erişim')}<ul class="link-list link-list-light">${report ? `<li>${ilink(articlePath(report), `<span>${esc(report.title)}</span><small>Politika raporu</small>`, P)}</li>` : ''}<li>${ilink('/yayinlar/', '<span>Yayınlar</span><small>Makaleler, kitap, araştırmalar</small>', P)}</li><li>${ilink('/basinda-ben/', '<span>Basın arşivi</span><small>Doğrulanmış haberler</small>', P)}</li><li><a href="https://fisideyonetim.com.tr/" rel="noopener" data-track="cikis"><span>Fi Side basın açıklamaları</span><small>fisideyonetim.com.tr</small></a></li><li><a href="https://yakom.org.tr/gelismeler" rel="noopener" data-track="cikis"><span>YAKOM gelişmeleri</span><small>yakom.org.tr</small></a></li></ul></div><div>${head2('Röportaj talepleri', 'İletişim')}<p>Röportaj ve basın taleplerinizi konu, yayın kuruluşu ve tarih bilgisiyle birlikte iletmeniz yanıt sürecini hızlandırır.</p><p><a class="email email-dark" href="mailto:${site.email}?subject=R%C3%B6portaj%20talebi">${site.email}</a></p></div></div>`)}`;
  page({ path: P, title: 'Basın Odası | Can Volkan Dökmeci biyografi ve portreler', description: 'Can Volkan Dökmeci basın odası: 50, 150 ve 300 kelimelik biyografiler, İngilizce biyografi, indirilebilir portreler ve röportaj talepleri.', h1: 'Basın Odası', body, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basın Odası', path: P }], sitemapImages: [{ loc: imgAbs('portrait', 1254), title: 'Can Volkan Dökmeci portresi' }, { loc: abs('/assets/img/office-1400.webp'), title: 'Can Volkan Dökmeci, ofis' }], priority: '0.8' });
  write('basin-odasi/biyografi.txt', `CAN VOLKAN DÖKMECİ — BİYOGRAFİ METİNLERİ\nKaynak: ${URL_}/basin-odasi/\nGüncelleme: ${bio.updated}\n\n--- Kısa (≈50 kelime) ---\n${bio.bio50}\n\n--- Orta (≈150 kelime) ---\n${bio.bio150}\n\n--- Uzun (≈300 kelime) ---\n${bio.bio300.join('\n\n')}\n\n--- English ---\n${bio.bioEn.join('\n\n')}\n\nİletişim: ${site.email}\n`);
}

/* --- İletişim --- */
{
  const P = '/iletisim/';
  const body = sec('', `<div class="page-head"><p class="kicker">İletişim</p><h1>İletişim</h1><p class="lead">Basın ve röportaj talepleri, akademik çalışmalar, kurumsal iş birliği ve konut mağdurlarının ortak sorunlarına yönelik temaslar için.</p></div>
<div class="split"><div><h2>E-posta</h2><p><a class="email email-dark" href="mailto:${site.email}">${site.email}</a></p><button class="copy" type="button" data-copy-text="${site.email}">E-posta adresini kopyala</button><p class="copy-status" role="status" aria-live="polite"></p><h2>Konular</h2><ul><li>Basın ve röportaj talepleri</li><li>Panel ve konuşma davetleri</li><li>Akademik ve kurumsal iş birliği</li><li>Yarım kalan konut projelerine ilişkin başvurular (${ext('https://yakom.org.tr/', 'YAKOM')} üzerinden)</li></ul><p>${ilink('/kart/', 'Dijital kartvizit', P)} · ${ilink('/basin-odasi/', 'Basın odası', P)}</p><p class="small muted">Bu site çerez kullanmaz.</p></div><div><h2>Bağlantılar</h2>${socialList(P)}</div></div>`);
  page({ path: P, title: 'İletişim | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci ile iletişim: basın, röportaj, panel ve iş birliği talepleri için e-posta adresi ve doğrulanmış sosyal medya profilleri.', h1: 'İletişim', body, pageType: 'ContactPage', webPageExtra: { mainEntity: { '@id': PERSON_ID } }, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'İletişim', path: P }], priority: '0.7' });
}

/* --- English --- */
{
  const P = '/en/';
  const body = `<section class="hero" data-stage><canvas class="wire" data-wire="hero" aria-hidden="true"></canvas><div class="hero-in"><div class="hero-text"><p class="kicker">Civil Society • Management • Writing</p><h1 data-depth="name"><span class="ln"><span>Can Volkan</span></span> <span class="ln"><span>Dökmeci</span></span></h1><p class="slogan">Experience from the field, solutions for society.</p><div class="hero-roles"><ul class="roles">${site.rolesEn.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div><p class="hero-cta"><a class="btn btn-gold" href="mailto:${site.email}">Contact</a> <a class="btn btn-ghost" href="${href('/', P)}" hreflang="tr" lang="tr">Türkçe</a></p></div><figure class="hero-portrait"><div class="hero-photo" data-depth="photo">${picture('portrait', 'Portrait of Can Volkan Dökmeci', { sizes: '(min-width: 900px) 440px, 48vw', eager: true, from: P })}</div><figcaption>Istanbul, Türkiye</figcaption></figure><span class="cue" aria-hidden="true"></span></div></section>
${sec('', `<header class="sec-head"><p class="kicker">Biography</p><h2>About Can Volkan Dökmeci</h2></header><div class="prose cols-2">${bio.bioEn.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`)}
${sec('section-alt', `<header class="sec-head"><p class="kicker">Key facts</p><h2>Verifiable dates</h2></header><dl class="facts"><div><dt>Professional career in logistics and operations since</dt><dd>2006</dd></div><div><dt>Independent units in the Fi Side project (project size)</dt><dd>3,296</dd></div><div><dt>Fi Side Completion Management founded</dt><dd>${enDate('2025-02-14')}</dd></div><div><dt>YAKOMDER founded</dt><dd>${enDate('2026-11-06')}</dd></div></dl>`)}
${sec('', `<header class="sec-head"><p class="kicker">Publications</p><h2>Selected writing</h2></header><div class="articles">${report ? `<article class="card"><p class="card-meta"><span>Policy report</span><time datetime="${FEAT.versionDate}">December 2026</time></p><h3><a href="${href(EN_REPORT, P)}">Türkiye Housing Completion Model 2027</a></h3><p>A seven-step proposal for completing stalled housing projects, with an English summary.</p><p class="card-foot">Zenodo, version ${FEAT.version}</p></article>` : ''}${articles.filter((a) => a.summaryEn).map((a) => `<article class="card"><p class="card-meta"><span>Essay</span><time datetime="${a.date}">July 2024</time></p><h3><a href="${href(articlePath(a), P)}">${esc(a.title)}</a></h3><p>${esc(a.summaryEn[0])}</p><p class="card-foot">${esc(a.periodical)}, Vol. ${a.volume}, No. ${a.issue}, pp. ${a.pages}</p></article>`).join('')}</div>`)}
${sec('section-alt', `<header class="sec-head"><p class="kicker">Press</p><h2>Short biography for media</h2></header><div class="bio-box" id="bio-en-short"><p>${esc(bio.bioEnShort)}</p></div><p class="small muted">Free to use with attribution. <a href="${href('/assets/img/portrait-1254.jpg', P)}" download>Download portrait (JPEG)</a></p>`)}
${sec('section-dark section-contact', `<div class="split"><div><header class="sec-head"><p class="kicker">Contact</p><h2>Press and interviews</h2></header><p><a class="email" href="mailto:${site.email}">${site.email}</a></p></div><div><h2 class="h3-light">Profiles</h2>${socialList(P, 'en')}</div></div>`)}`;
  page({ path: P, lang: 'en', title: 'Can Volkan Dökmeci | Founder of YAKOMDER, Chair of Fi Side', ogTitle: 'Can Volkan Dökmeci', description: 'Can Volkan Dökmeci is founding president of YAKOMDER, an association for rights holders of unfinished housing in Türkiye, and chairs Fi Side Completion Management.', h1: 'Can Volkan Dökmeci', hero: true, body, pageType: 'ProfilePage', webPageExtra: { mainEntity: { '@id': PERSON_ID } }, crumbs: [{ name: 'English', path: '/en/' }], alternates: [{ lang: 'tr', path: '/' }, { lang: 'en', path: '/en/' }, { lang: 'x-default', path: '/' }], priority: '0.7', bodyClass: 'home' });
}

/* --- English: rapor özeti --- */
if (report) {
  const P = EN_REPORT;
  const title = 'Türkiye Housing Completion Model 2027';
  const desc = 'English summary of Can Volkan Dökmeci\'s seven-step policy proposal for completing stalled housing projects in Türkiye, with a 24-month pilot.';
  const body = sec('', `<article class="article"><header class="page-head"><p class="kicker">Policy report · English summary</p><h1>${title}</h1><p class="lead">A seven-step proposal for completing stalled housing projects in Türkiye.</p><p class="byline"><a href="${href('/en/', P)}">${esc(site.name)}</a> · December 2026</p></header><div class="split"><div class="prose">${md(fs.readFileSync(path.join(ROOT, 'content/en/housing-completion-model-2027.md'), 'utf8'))}</div><aside class="side-box"><h2>Full report</h2><p>The full text is in Turkish.</p><p>${ext(doiUrl(FEAT.doi), `Version ${FEAT.version} on Zenodo (${FEAT.versionPages} pages)`, '', 'en')}</p><p><a href="${href(articlePath(report), P)}" hreflang="tr">Turkish web version</a></p><h3>Cite as</h3><p class="cite">Dökmeci, C. V. (2026). <span lang="tr">${esc(report.title)}</span> (Version ${FEAT.version}). Zenodo. ${doiUrl(FEAT.doi)}</p></aside></div></article>`);
  page({ path: P, lang: 'en', title: `${title} | Can Volkan Dökmeci`, description: desc, h1: title, body, ogType: 'article', light: true, ld: [{ '@type': 'Article', '@id': `${abs(P)}#article`, headline: title, description: desc, datePublished: '2026-12-25', author: { '@id': PERSON_ID }, inLanguage: 'en', about: { '@id': `${abs(articlePath(report))}#article` }, image: { '@id': `${URL_}/#portrait` } }], alternates: [{ lang: 'tr', path: articlePath(report) }, { lang: 'en', path: P }], crumbs: [{ name: 'Home', path: '/en/' }, { name: title, path: P }], priority: '0.7' });
}

/* --- Görüş ve analizler / Çözüm önerileri --- */
for (const [sec, list, title, lead, desc] of [
  ['gorusler', opinions, 'Görüş ve analizler', 'Yarım kalan konut projeleri, hak sahipliği ve yönetişim üzerine görüş yazıları ve analizler.', 'Can Volkan Dökmeci\'nin yarım kalan konut projeleri, hak sahipliği ve şeffaf yönetim üzerine görüş yazıları ve analizleri.'],
  ['cozum-onerileri', proposals, 'Çözüm önerileri', 'Yarım kalan konut projelerinin tamamlanmasına yönelik model ve politika önerileri.', 'Can Volkan Dökmeci\'nin yarım kalan konut projelerinin tamamlanmasına yönelik model ve kamu politikası önerileri.'],
]) {
  const P = `/${sec}/`;
  const body = sec_(list, P, title, lead);
  page({ path: P, title: `${title} | Can Volkan Dökmeci`, description: desc, h1: title, body, pageType: 'CollectionPage', webPageExtra: list.length ? { mainEntity: itemList(list.map((a) => ({ url: abs(articlePath(a)), name: a.title }))) } : {}, crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: '/yayinlar/' }, { name: title, path: P }], index: list.length >= TH, priority: '0.6' });
}
function sec_(list, P, title, lead) {
  return sec('', `<div class="page-head"><p class="kicker">${esc(title)}</p><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div>${list.length ? `<div class="articles">${list.map((a) => articleCard(a, P, 2)).join('')}</div>` : '<p>Bu bölümde henüz yayımlanmış içerik bulunmuyor.</p>'}`);
}

/* --- Faaliyet raporları --- */
{
  const P = '/faaliyet-raporlari/';
  const body = sec('', `<div class="page-head"><p class="kicker">Faaliyet raporları</p><h1>Faaliyet raporları</h1><p class="lead">Fi Side Tamamlama Yönetimi ve YAKOMDER çalışmalarına ilişkin dönemsel faaliyet raporları.</p></div>${reports.length ? `<ul class="doc-list">${reports.map((r) => `<li><div><p class="card-meta"><span>${esc(r.period || '')}</span><time datetime="${r.date}">${trDate(r.date)}</time></p><h2>${esc(r.title)}</h2><p>${esc(r.summary || '')}</p></div>${r.file ? `<a class="btn btn-outline" href="${href('/assets/dosyalar/' + r.file, P)}" download data-track="indirme">PDF indir</a>` : ''}</li>`).join('')}</ul>` : '<p>Bu bölümde henüz yayımlanmış rapor bulunmuyor.</p>'}`);
  page({ path: P, title: 'Faaliyet Raporları | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin Fi Side Tamamlama Yönetimi ve YAKOMDER çalışmalarına ilişkin dönemsel faaliyet raporları.', h1: 'Faaliyet raporları', body, pageType: 'CollectionPage', crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Yayınlar', path: '/yayinlar/' }, { name: 'Faaliyet raporları', path: P }], index: reports.length >= TH, priority: '0.5' });
}

/* --- Etkinlikler ve konferanslar --- */
{
  const P = '/etkinlikler/';
  const body = sec('', `<div class="page-head"><p class="kicker">Etkinlikler</p><h1>Etkinlikler ve konferanslar</h1><p class="lead">Katıldığı konferans, panel, toplantı ve etkinlikler.</p></div>${events.length ? `<ul class="doc-list">${events.map((e) => `<li><div><p class="card-meta"><span>${esc(e.role || '')}</span><time datetime="${e.date}">${trDate(e.date)}</time></p><h2>${esc(e.title)}</h2><p>${esc(e.place || '')}</p></div>${e.url ? ext(e.url, 'Ayrıntılar', 'btn btn-outline') : ''}</li>`).join('')}</ul>` : '<p>Bu bölümde henüz yayımlanmış etkinlik bulunmuyor.</p>'}`);
  page({ path: P, title: 'Etkinlikler ve Konferanslar | Can Volkan Dökmeci', description: 'Can Volkan Dökmeci\'nin katıldığı konferans, panel, toplantı ve etkinlikler; tarih, yer ve görev bilgileriyle.', h1: 'Etkinlikler', body, pageType: 'CollectionPage', ld: events.map((e, i) => ({ '@type': 'Event', '@id': `${abs(P)}#etkinlik-${i + 1}`, name: e.title, startDate: e.date, location: e.place ? { '@type': 'Place', name: e.place } : undefined, performer: { '@id': PERSON_ID }, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled' })), crumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Basında', path: '/basinda-ben/' }, { name: 'Etkinlikler', path: P }], index: events.length >= TH, priority: '0.5' });
}

/* --- 404 --- */
page({ path: '/404.html', title: 'Sayfa bulunamadı | Can Volkan Dökmeci', description: 'Aradığınız sayfa bulunamadı. Ana sayfaya, biyografiye, yayınlara, basın arşivine veya iletişim sayfasına buradan ulaşabilirsiniz.', h1: 'Sayfa bulunamadı', index: false, crumbs: [{ name: 'Ana sayfa', path: '/' }],
  body: sec('', `<div class="page-head"><p class="kicker">404</p><h1>Sayfa bulunamadı</h1><p class="lead">Aradığınız sayfa taşınmış ya da kaldırılmış olabilir.</p></div><ul class="tiles">${[['/', 'Ana sayfa'], ['/hakkimda/', 'Hakkımda'], ['/yayinlar/', 'Yayınlar'], ['/basinda-ben/', 'Basında'], ['/iletisim/', 'İletişim']].map(([p, t]) => `<li><a href="${href(p, '/404.html')}"><h2>${t}</h2><span aria-hidden="true">→</span></a></li>`).join('')}</ul>`) });

/* ================= MAKİNE DOSYALARI ================= */
const indexed = pagesOut.filter((p) => p.index && p.path !== '/404.html');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${indexed.map((p) => `  <url>
    <loc>${abs(p.path)}</loc>
    <lastmod>${p.modified}</lastmod>${p.alternates ? '\n' + p.alternates.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${abs(a.path)}"/>`).join('\n') : ''}${p.images.map((i) => `
    <image:image><image:loc>${i.loc}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`).join('')}
  </url>`).join('\n')}
</urlset>
`);

const feedItems = [
  ...allArticles.map((a) => ({ title: a.title, link: abs(articlePath(a)), date: a.date, desc: a.description || (a.summaryTr || [])[0] || '', cat: 'Yayın' })),
  ...press.map((p) => ({ title: `${p.outlet}: ${p.title}`, link: p.url, date: p.date, desc: p.summary, cat: 'Basında' })),
].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(site.name)} — Yazılar ve basın</title>
<link>${URL_}/</link>
<description>${esc(site.name)}: yayınlar, makaleler ve basında yer alan haberler.</description>
<language>tr</language>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
<atom:link href="${abs('/feed.xml')}" rel="self" type="application/rss+xml"/>
${feedItems.map((i) => `<item><title>${esc(i.title)}</title><link>${esc(i.link)}</link><guid isPermaLink="true">${esc(i.link)}</guid><pubDate>${rfc822(i.date)}</pubDate><category>${i.cat}</category><description>${esc(i.desc)}</description></item>`).join('\n')}
</channel>
</rss>
`);

const ai = site.aiCrawlers;
const searchBots = ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'DuckAssistBot'];
const trainingBots = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent', 'Bytespider', 'Amazonbot'];
write('robots.txt', `# canvolkandokmeci.com — robots.txt (tools/build.mjs tarafından üretilir)
# Arama motorları ve yapay zekâ destekli arama sistemleri için açık bir kişisel bilgi sitesidir.

User-agent: *
Allow: /
Disallow: /content/
Disallow: /tools/

# Yapay zekâ destekli arama botları (yanıtlarda kaynak gösterir) — content/site.json > aiCrawlers.search
${searchBots.map((b) => `User-agent: ${b}`).join('\n')}
${ai.search ? 'Allow: /' : 'Disallow: /'}
Disallow: /content/
Disallow: /tools/

# Model eğitimi için veri toplayan botlar — content/site.json > aiCrawlers.training
${trainingBots.map((b) => `User-agent: ${b}`).join('\n')}
${ai.training ? 'Allow: /' : 'Disallow: /'}
Disallow: /content/
Disallow: /tools/

Sitemap: ${abs('/sitemap.xml')}
`);

write('llms.txt', `# ${site.name}

> ${bio.bio50}

Bu dosya, yapay zekâ destekli arama ve yanıt sistemlerinin siteyi özetlemesine yardımcı olmak için hazırlanmış deneysel bir rehberdir (llms.txt önerisi). Sıralama veya görünürlük garantisi sağlamaz. Bilgilerin kaynağı aşağıdaki sayfalardır.

## Kimlik
- Ad: ${site.name} (diğer yazımlar: ${site.alternateName.join(', ')})
- Görevler: ${site.roles.join('; ')}
- Konum: ${site.location}
- Kalıcı kimlik: ${PERSON_ID}
- Kurumsal biyografiler: ${site.profiles.slice(0, 3).map((p) => p.url).join(' ; ')}

## Doğrulanabilir tarihler
- 2006: Lojistik alanında profesyonel kariyerin başlangıcı
- 2025-02-14: Fi Side Kat İrtifakı Sahipleri İnşaatı Tamamlama Yönetimi kuruldu; Yönetim Kurulu Başkanı
- 2026-11-06: Yarım Kalan Konut Mağdurları Derneği (YAKOMDER) kuruldu; Kurucu Başkan (Dernek Kütük No: 34-301-037)
- Fi Side projesi 3.296 bağımsız bölümden oluşur (bu sayı projenin büyüklüğüdür, temsil edilen kişi sayısı değildir)

## Ana sayfalar
- [Hakkımda — biyografi ve sık sorulan sorular](${abs('/hakkimda/')})
- [Özgeçmiş](${abs('/ozgecmis/')})
- [Fi Side Tamamlama Yönetimi](${abs('/fi-side/')})
- [YAKOMDER](${abs('/yakom/')})
- [Sivil toplum çalışmaları](${abs('/sivil-toplum/')})
- [Yayınlar](${abs('/yayinlar/')})
- [Basında (doğrulanmış basın arşivi)](${abs('/basinda-ben/')})
- [Basın odası (50/150/300 kelimelik biyografiler)](${abs('/basin-odasi/')})
- [English](${abs('/en/')})

## Yayınlar
${report ? `- [${report.title}](${abs(articlePath(report))}) — Politika raporu, yedi maddelik öneri; güncel sürüm ${FEAT.version} (Zenodo): ${doiUrl(FEAT.doi)}\n- [Türkiye Housing Completion Model 2027 — English summary](${abs(EN_REPORT)})\n` : ''}${articles.map((a) => `- [${a.title}](${abs(articlePath(a))}) — ${a.kind}, ${a.periodical ? `${a.periodical} ${a.volume}(${a.issue}), ${a.pages}` : a.publisher}, ${a.dateLabel || trDate(a.date)}`).join('\n')}
${[...books, ...research].map((p) => `- ${p.title} — ${p.kind}; durum: ${STATUS[p.status]} (yayımlanmamıştır)`).join('\n')}

## Basında
${press.filter((p) => p.type !== 'kurumsal').map((p) => `- ${p.date} · ${p.outlet}${p.agency ? ` (${p.agency})` : ''}: ${p.title} — ${p.url}`).join('\n')}

## Notlar
- Profesyonel deneyim kurum adı verilmeden, sektör ve görevler üzerinden aktarılır.
- Hazırlık veya değerlendirme aşamasındaki çalışmalar yayımlanmış değildir.
- İletişim: ${site.email}
`);

write('assets/arama.json', JSON.stringify(searchIndex));
write('manifest.webmanifest', JSON.stringify({ name: site.name, short_name: 'C. V. Dökmeci', description: bio.bio50, lang: 'tr', start_url: '/', scope: '/', display: 'standalone', background_color: '#F7F5F0', theme_color: '#310B17', icons: [
  { src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
  { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
  { src: '/assets/img/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 2) + '\n');

if (site.verification.googleFile && /^google[0-9a-f]+\.html$/.test(site.verification.googleFile)) write(site.verification.googleFile, `google-site-verification: ${site.verification.googleFile}`);

/* ---------- Yazma ve eski dosya temizliği ---------- */
function write(rel, content) {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  written.add(rel);
}
const manifestPath = path.join(OUT, 'tools/.uretilen-dosyalar.json');
let previous = [];
try { previous = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch {}
for (const rel of previous) {
  if (!written.has(rel)) {
    const p = path.join(OUT, rel);
    if (fs.existsSync(p)) { fs.unlinkSync(p); console.log('kaldırıldı (artık üretilmiyor):', rel); }
  }
}
fs.writeFileSync(manifestPath, JSON.stringify([...written].sort(), null, 2) + '\n');
/* ---------- Bütünlük kontrolü: bağlantı verilen her yerel dosya gerçekten var mı? ---------- */
{
  const missing = [];
  for (const rel of written) {
    if (!rel.endsWith('.html')) continue;
    const html = fs.readFileSync(path.join(OUT, rel), 'utf8');
    const from = '/' + rel.replace(/index\.html$/, '');
    for (const m of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
      for (const raw of m[1].split(',').map((x) => x.trim().split(' ')[0])) {
        if (!raw || /^(https?:|mailto:|tel:|data:|#)/.test(raw)) continue;
        let p = raw.split('#')[0].split('?')[0];
        if (!p) continue;
        p = p.startsWith('/') ? p : path.posix.join(from === '/404.html' ? '/' : from, p);
        const target = path.join(OUT, p.endsWith('/') ? p + 'index.html' : p);
        if (!fs.existsSync(target)) missing.push(`${rel} → ${raw}`);
      }
    }
  }
  for (const f of ['sitemap.xml', 'robots.txt', 'feed.xml', 'manifest.webmanifest', 'llms.txt', '404.html', 'favicon.ico', 'apple-touch-icon.png', 'CNAME']) if (!fs.existsSync(path.join(OUT, f))) missing.push(`(zorunlu dosya) ${f}`);
  if (missing.length) { console.error('EKSİK DOSYALAR:\n' + [...new Set(missing)].join('\n')); process.exitCode = 1; }
  else console.log('Bütünlük kontrolü: bağlantı verilen tüm yerel dosyalar mevcut.');
}
console.log(`Tamam: ${pagesOut.length} sayfa (${indexed.length} indekslenebilir), ${written.size} dosya üretildi${PREVIEW ? ' [önizleme kipi]' : ''}.`);


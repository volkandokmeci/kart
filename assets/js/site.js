/* Can Volkan Dökmeci — küçük, bağımlılıksız etkileşim katmanı.
   İçerik JavaScript olmadan da eksiksiz okunur; bu dosya yalnızca menü, kopyalama,
   eski bağlantı yönlendirmesi, ölçüm olayları, galeri ve küçük etkileşimler ekler.
   Kaydırma animasyonları JavaScript değil, CSS (scroll-driven animations) ile çalışır. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');

  /* Eski tek sayfalık sitenin #bağlantılarını yeni sayfalara yönlendir */
  var old = { '#hakkimda': '/hakkimda/', '#calismalar': '/calismalarim/', '#yayinlar': '/yayinlar/', '#sosyal': '/videolar/', '#basin': '/basinda-ben/', '#iletisim': '/iletisim/' };
  if ((location.pathname === '/' || /\/index\.html$/.test(location.pathname)) && old[location.hash]) {
    location.replace(old[location.hash]);
    return;
  }

  /* Mobil menü */
  var toggle = d.querySelector('.nav-toggle'), nav = d.getElementById('site-nav');
  /* Tam ekran menü açıkken arkadaki içerik klavyeye ve ekran okuyucuya kapatılır */
  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    d.body.style.overflow = open ? 'hidden' : '';
    [d.getElementById('main'), d.querySelector('.site-footer')].forEach(function (x) { if (x) x.inert = open; });
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('open'));
    });
    window.matchMedia('(min-width:1080px)').addEventListener('change', function () { setMenu(false); });
  }
  /* Alt menüler: klavye ve dokunmatik için aç/kapat */
  d.querySelectorAll('.sub-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.parentElement, open = !li.classList.contains('open');
      d.querySelectorAll('.has-sub.open').forEach(function (x) { x.classList.remove('open'); x.querySelector('.sub-toggle').setAttribute('aria-expanded', 'false'); });
      li.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
    });
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    d.querySelectorAll('.has-sub.open').forEach(function (x) { x.classList.remove('open'); x.querySelector('.sub-toggle').setAttribute('aria-expanded', 'false'); });
    if (nav && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  d.addEventListener('click', function (e) {
    if (!e.target.closest('.has-sub')) d.querySelectorAll('.has-sub.open').forEach(function (x) { x.classList.remove('open'); x.querySelector('.sub-toggle').setAttribute('aria-expanded', 'false'); });
  });

  /* Etkileşimli zaman çizelgesi (erişilebilir sekme düzeni) */
  d.querySelectorAll('[data-journey]').forEach(function (j) {
    var tabs = [].slice.call(j.querySelectorAll('[role="tab"]'));
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        x.classList.toggle('is-done', tabs.indexOf(x) < tabs.indexOf(t));
        d.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === 'Home') n = tabs[0];
        else if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    var cur = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[tabs.length - 1];
    select(cur);
  });

  /* Yazdır düğmesi */
  d.querySelectorAll('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });

  /* Metin ve e-posta kopyalama */
  d.querySelectorAll('[data-copy-target],[data-copy-text]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.copyText || (d.getElementById(b.dataset.copyTarget) || {}).innerText || '';
      var status = b.parentElement.querySelector('.copy-status');
      var label = b.textContent;
      function done(ok) {
        if (status) status.textContent = ok ? 'Kopyalandı.' : 'Kopyalanamadı; metni seçip kopyalayabilirsiniz.';
        else { b.textContent = ok ? (root.lang === 'en' ? 'Copied' : 'Kopyalandı') : label; setTimeout(function () { b.textContent = label; }, 1800); }
      }
      if (navigator.clipboard) navigator.clipboard.writeText(t.trim()).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  });

  /* Ölçüm: basın, sosyal medya ve dış bağlantı tıklamaları (yalnızca GoatCounter etkinse) */
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-track]');
    if (!a || !window.goatcounter || !window.goatcounter.count) return;
    window.goatcounter.count({ path: 'tik/' + a.dataset.track + '/' + a.hostname + a.pathname, title: a.textContent.trim().slice(0, 80), event: true });
  });

  /* Üst bölüm: kahraman alanın üstünde saydam, kaydırınca dolu */
  var header = d.querySelector('.site-header'), hero = d.querySelector('.hero');
  if (hero && header && 'IntersectionObserver' in window) {
    var mark = d.createElement('i');
    mark.setAttribute('aria-hidden', 'true');
    mark.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:90px;pointer-events:none';
    d.body.appendChild(mark);
    new IntersectionObserver(function (e) { header.classList.toggle('is-solid', !e[0].isIntersecting); }).observe(mark);
  }

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches;

  /* Kahraman alan: fareye duyarlı, birkaç piksellik derinlik. Yalnızca hareket oldukça çalışır. */
  var stage = d.querySelector('[data-stage]');
  if (stage && fine && !calm) {
    var photo = stage.querySelector('[data-depth="photo"]'), name = stage.querySelector('[data-depth="name"]');
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    var tick = function () {
      x += (tx - x) * 0.07; y += (ty - y) * 0.07;
      photo.style.transform = 'translate3d(' + (-x * 14).toFixed(2) + 'px,' + (-y * 9).toFixed(2) + 'px,0)';
      name.style.transform = 'translate3d(' + (x * 7).toFixed(2) + 'px,' + (y * 4).toFixed(2) + 'px,0)';
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    var aim = function (a, b) { tx = a; ty = b; if (!raf) raf = requestAnimationFrame(tick); };
    stage.addEventListener('pointermove', function (e) { aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    stage.addEventListener('pointerleave', function () { aim(0, 0); });
  }

  /* Düğmelerde hafif çekim */
  if (fine && !calm) d.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.18).toFixed(1) + 'px';
    });
    b.addEventListener('pointerleave', function () { b.style.translate = ''; });
  });

  /* Sayaç: yalnızca bağımsız bölüm sayısı. HTML'deki gerçek değer korunur; görünmeden önce değiştirilmez. */
  if (!calm && 'IntersectionObserver' in window) d.querySelectorAll('.facts dd').forEach(function (el) {
    var raw = el.textContent, m = raw.match(/^(\d)([.,])(\d{3})$/);
    if (!m) return;
    var end = Number(m[1] + m[3]);
    var o = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      o.disconnect();
      el.style.minWidth = el.offsetWidth + 'px';
      var t0 = performance.now();
      (function step(t) {
        var p = Math.min(1, Math.max(0, (t - t0) / 1100)), v = Math.round(end * (0.72 + 0.28 * (1 - Math.pow(1 - p, 3))));
        el.textContent = p < 1 ? String(v).replace(/(\d)(\d{3})$/, '$1' + m[2] + '$2') : raw;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 1 });
    o.observe(el);
  });

  /* Galeri: büyütülmüş görünüm (ok tuşları, Esc, dokunarak kaydırma) */
  var gallery = d.querySelector('[data-gallery]');
  if (gallery && window.HTMLDialogElement) {
    var figs = [].slice.call(gallery.querySelectorAll('figure')), at = 0, box = d.createElement('dialog');
    var icon = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg>'; };
    box.className = 'lightbox';
    box.setAttribute('aria-label', 'Fotoğraf görüntüleyici');
    box.innerHTML = '<figure><img alt=""><figcaption aria-live="polite"></figcaption></figure><button class="lb-geri" type="button" aria-label="Önceki fotoğraf">' + icon('M15 4 7 12l8 8') + '</button><button class="lb-ileri" type="button" aria-label="Sonraki fotoğraf">' + icon('m9 4 8 8-8 8') + '</button><button class="lb-kapat" type="button" aria-label="Kapat">' + icon('M5 5l14 14M19 5 5 19') + '</button>';
    d.body.appendChild(box);
    var big = box.querySelector('img'), cap = box.querySelector('figcaption');
    var show = function (n) {
      at = (n + figs.length) % figs.length;
      var set = figs[at].querySelector('source[type="image/webp"]').srcset.split(', ');
      big.src = set[set.length - 1].split(' ')[0];
      big.alt = figs[at].querySelector('img').alt;
      cap.textContent = figs[at].querySelector('figcaption').textContent;
    };
    var morph = function (fn) { if (d.startViewTransition && !calm) d.startViewTransition(fn); else fn(); };
    figs.forEach(function (f, i) {
      var pic = f.querySelector('picture'), b = d.createElement('button');
      b.type = 'button'; b.className = 'zoom'; b.setAttribute('aria-label', 'Büyüt: ' + f.querySelector('figcaption').textContent);
      pic.replaceWith(b); b.appendChild(pic);
      b.addEventListener('click', function () { show(i); box.showModal(); d.documentElement.style.overflow = 'hidden'; });
    });
    box.addEventListener('close', function () { d.documentElement.style.overflow = ''; figs[at].querySelector('.zoom').focus(); });
    box.querySelector('.lb-kapat').addEventListener('click', function () { box.close(); });
    box.querySelector('.lb-geri').addEventListener('click', function () { morph(function () { show(at - 1); }); });
    box.querySelector('.lb-ileri').addEventListener('click', function () { morph(function () { show(at + 1); }); });
    box.addEventListener('click', function (e) { if (e.target === box || e.target.tagName === 'FIGURE') box.close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') morph(function () { show(at - 1); });
      if (e.key === 'ArrowRight') morph(function () { show(at + 1); });
    });
    var sx = 0;
    box.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
})();

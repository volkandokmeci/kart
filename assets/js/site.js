/* Can Volkan Dökmeci — küçük, bağımlılıksız etkileşim katmanı.
   İçerik JavaScript olmadan da eksiksiz okunur; bu dosya yalnızca menü, kopyalama,
   eski bağlantı yönlendirmesi, ölçüm olayları ve sade görünme efekti ekler. */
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
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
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
    if (nav && nav.classList.contains('open')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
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

  /* Sade görünme efekti */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var els = d.querySelectorAll('.card,.org,.press-item,.areas li,.tiles li,.vid,.qa');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return;
      el.classList.add('reveal'); io.observe(el);
    });
  }
})();

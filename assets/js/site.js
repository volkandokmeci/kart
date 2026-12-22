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

  /* ---------- Mimari çizim: kütüphanesiz WebGL ----------
     Bir evle başlar, bloklara dönüşür; son blok bilinçli olarak yarım kalır.
     Kendi kendine dönmez: yalnızca açılışta, fare hareketinde ve kaydırmada kare çizer. */
  function wire(cv) {
    var gl = cv.getContext('webgl', { alpha: true, antialias: innerWidth >= 900 || devicePixelRatio < 2, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return;
    var isHero = cv.dataset.wire === 'hero', V = [], F = 0.36;
    /* a, b: uçlar · t0, t1: çizim sırası · k: parlaklık */
    function L(a, b, t0, t1, k) { V.push(a[0], a[1], a[2], t0, k, b[0], b[1], b[2], t1, k); }
    function poly(ps, t0, t1, k) { for (var i = 1; i < ps.length; i++) L(ps[i - 1], ps[i], t0 + (t1 - t0) * (i - 1) / (ps.length - 1), t0 + (t1 - t0) * i / (ps.length - 1), k); }
    function box(x, z, w, d, n, done, t) {
      var x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, H = n * F, c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], i, y;
      c.forEach(function (q, m) { L([q[0], 0, q[1]], [q[0], (done < n && m === 1 ? n - 1.6 : n) * F, q[1]], t, t + 0.34, 1); });
      for (i = 0; i <= n; i++) {
        y = i * F; var s = t + 0.34 * i / n, edge = i === 0 || i === n;
        if (i > done) { L([x0, y, z1], [x0 + w * (i % 2 ? 0.62 : 0.86), y, z1], s, s + 0.05, 0.5); continue; }
        poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]], s, s + 0.06, edge ? 0.9 : 0.34);
      }
      for (i = 1; i < 4; i++) {
        L([x0 + w * i / 4, 0, z1], [x0 + w * i / 4, Math.min(done, n) * F, z1], t + 0.1, t + 0.42, 0.2);
        L([x1, 0, z0 + d * i / 4], [x1, Math.min(done, n) * F, z0 + d * i / 4], t + 0.1, t + 0.42, 0.2);
      }
    }
    /* Ev */
    (function () {
      var x0 = -6.3, x1 = -5.3, z0 = -0.45, z1 = 0.45, h = 0.62, r = 1.12, m = -5.8;
      [z0, z1].forEach(function (z) { poly([[x0, 0, z], [x0, h, z], [m, r, z], [x1, h, z], [x1, 0, z], [x0, 0, z]], 0, 0.12, 1.25); });
      L([m, r, z0], [m, r, z1], 0.1, 0.14, 1.25); L([x0, h, z0], [x0, h, z1], 0.1, 0.14, 1.25); L([x1, h, z0], [x1, h, z1], 0.1, 0.14, 1.25);
      poly([[-5.92, 0, z1], [-5.92, 0.38, z1], [-5.68, 0.38, z1], [-5.68, 0, z1]], 0.1, 0.16, 1.25);
    })();
    [[-4.3, 0.3, 0.9, 0.9, 3], [-3.2, -1.3, 1, 1, 5], [-2.7, 0.9, 0.95, 0.95, 4], [-1.5, -0.5, 1, 1, 7], [-0.4, 1.3, 1, 1, 6], [0, -1.7, 1.1, 1.1, 9], [1.3, -0.1, 1.1, 1.1, 10], [2.5, 1.5, 1, 1, 8], [2.9, -1.6, 1.15, 1.15, 12]].forEach(function (b, i) { box(b[0], b[1], b[2], b[3], b[4], b[4], 0.1 + i * 0.045); });
    /* Yarım kalan blok ve vinç */
    box(4.5, 0.2, 1.3, 1.3, 13, 8, 0.56);
    (function () {
      var x = 5.6, z = 0.2, H = 5.7, i;
      L([x - 0.09, 0, z], [x - 0.09, H, z], 0.6, 0.9, 1); L([x + 0.09, 0, z], [x + 0.09, H, z], 0.6, 0.9, 1);
      for (i = 0; i < 24; i++) L([x + (i % 2 ? 0.09 : -0.09), i * H / 24, z], [x + (i % 2 ? -0.09 : 0.09), (i + 1) * H / 24, z], 0.6 + i * 0.0125, 0.61 + i * 0.0125, 0.55);
      poly([[x + 0.9, H - 0.12, z], [x - 2.7, H - 0.12, z], [x, H + 0.42, z], [x + 0.9, H - 0.12, z]], 0.88, 0.97, 1);
      poly([[x - 1.9, H - 0.12, z], [x - 1.9, H - 1.05, z]], 0.95, 0.99, 0.9);
    })();
    /* Zemin aksları */
    for (var g = -3; g <= 3; g++) L([-7.4, 0, g], [7, 0, g], 0, 0.5 + 0.05 * Math.abs(g), g ? 0.13 : 0.2);
    for (g = -7; g <= 7; g++) L([g, 0, -3], [g, 0, 3], 0.05 + (g + 7) * 0.03, 0.2 + (g + 7) * 0.03, 0.13);

    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec2 q;uniform vec2 r,o;uniform float s,a,e;varying vec2 v;varying float z;void main(){float c=cos(a),n=sin(a);float x=p.x*c-p.z*n,d=p.x*n+p.z*c;float w=1.0-d*0.052;vec2 k=vec2(o.x+x*s/w,o.y-p.y*s/w+d*e*s/w);gl_Position=vec4(k.x/r.x*2.0-1.0,1.0-k.y/r.y*2.0,0.0,1.0);v=q;z=clamp(0.62+d*0.13,0.22,1.0);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform float g,m;varying vec2 v;varying float z;void main(){if(v.x>g)discard;float h=smoothstep(g-0.09,g,v.x)*step(g,0.999);float a=min(1.0,v.y*z*m+h*0.7*m);gl_FragColor=vec4(mix(vec3(0.80,0.68,0.45),vec3(1.0,0.94,0.80),h)*a,a);}'));
    gl.linkProgram(pr);
    /* Derleme arka planda biter; sonucu beklerken sayfa kilitlenmez */
    var par = gl.getExtension('KHR_parallel_shader_compile'), tries = 0;
    (function wait() {
      if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR) && tries++ < 100) return setTimeout(wait, 50);
      setTimeout(start, par ? 0 : 250);
    })();
    function start() {
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    var ap = gl.getAttribLocation(pr, 'p'), aq = gl.getAttribLocation(pr, 'q'), U = {};
    gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(aq); gl.vertexAttribPointer(aq, 2, gl.FLOAT, false, 20, 12);
    ['r', 'o', 's', 'a', 'e', 'g', 'm'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    var W, H, S, cx, cy, dim, host = cv.parentElement, t0 = 0, seen = true, raf = 0, tx = 0, ty = 0, mx = 0, my = 0;
    function size() {
      var b = cv.getBoundingClientRect(), wide = b.width >= 900, dpr = Math.min(window.devicePixelRatio || 1, wide ? 2 : 1.75);
      W = b.width; H = b.height; if (!W || !H) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
      if (isHero) {
        var h = host.querySelector('h1').getBoundingClientRect(), f = host.querySelector('.hero-portrait').getBoundingClientRect();
        if (wide) { S = Math.min((h.top - b.top) * 0.103, (f.left - h.left) / 12.6); cx = Math.min(W * 0.42, f.left - b.left - S * 6.1); cy = h.top - b.top - 14; dim = 0.9; }
        else { S = Math.min(W * 0.074, 58); cx = W - S * 5.7; cy = f.bottom - b.top - 2; dim = 0.72; }
      } else { S = Math.min(H * 0.12, W * 0.042); cx = W - S * 6.9; cy = H - S * 0.5; dim = wide ? 0.62 : 0.4; }
      gl.uniform2f(U.r, W, H); gl.uniform2f(U.o, cx, cy); gl.uniform1f(U.s, S); gl.uniform1f(U.m, dim);
    }
    function frame(now) {
      raf = 0; if (!t0) t0 = now;
      var pT = calm ? 1 : Math.min(1, (now - t0) / (fine ? 3000 : 1900)), ease = 1 - Math.pow(1 - pT, 2.2);
      mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
      var sc = calm || !fine ? 0 : Math.max(0, Math.min(1, -host.getBoundingClientRect().top / (H || 1)));
      gl.uniform1f(U.g, ease * 1.02);
      gl.uniform1f(U.a, 0.42 + (1 - ease) * 0.3 + mx * 0.2 - sc * 0.55);
      gl.uniform1f(U.e, 0.2 + my * 0.05 + sc * 0.16);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.LINES, 0, V.length / 5);
      if (pT < 1 || Math.abs(tx - mx) + Math.abs(ty - my) > 0.003) ask();
    }
    function ask() { if (!raf && seen) raf = requestAnimationFrame(frame); }
    size(); ask();
    new ResizeObserver(function () { size(); ask(); }).observe(host);
    new IntersectionObserver(function (x) { seen = x[0].isIntersecting; ask(); }).observe(cv);
    if (!calm) {
      if (fine) addEventListener('scroll', ask, { passive: true });
      if (fine) host.addEventListener('pointermove', function (x) { tx = x.clientX / innerWidth * 2 - 1; ty = x.clientY / innerHeight * 2 - 1; ask(); }, { passive: true });
    }
    cv.addEventListener('webglcontextlost', function (x) { x.preventDefault(); seen = false; });
    }
  }
  var cvs = d.querySelectorAll('canvas[data-wire]');
  if (cvs.length && window.ResizeObserver && window.IntersectionObserver) {
    var go = function () { (window.requestIdleCallback || setTimeout)(function () { cvs.forEach(wire); }); };
    var ready = function () { if (d.fonts && d.fonts.ready) d.fonts.ready.then(go); else go(); };
    if (d.readyState === 'complete') ready(); else addEventListener('load', ready);
  }

  /* ---------- Site içi arama: Ctrl K, ⌘ K veya / ---------- */
  var opener = d.querySelector('.ara-ac');
  if (opener && window.HTMLDialogElement) {
    var rootUrl = new URL('../../', d.querySelector('script[src*="site.js"]').src), data = null, dlg, inp, lst, msg, sel = -1;
    if (/Mac|iPhone|iPad/.test(navigator.platform)) opener.querySelector('kbd').textContent = '⌘ K';
    var fold = function (v) { return v.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, function (c) { return 'cgiosuaiu'['çğıöşüâîû'.indexOf(c)]; }).replace(/i\u0307/g, 'i'); };
    var mark = function (el, text, words) {
      var f = fold(text), hit = [], i;
      words.forEach(function (w) { i = f.indexOf(w); if (i >= 0) hit.push([i, i + w.length]); });
      hit.sort(function (a, b) { return a[0] - b[0]; }); i = 0;
      hit.forEach(function (h) { if (h[0] < i) return; el.append(text.slice(i, h[0])); var m = d.createElement('mark'); m.textContent = text.slice(h[0], h[1]); el.append(m); i = h[1]; });
      el.append(text.slice(i));
    };
    var pick = function (n) {
      var it = lst.children; if (!it.length) return;
      if (it[sel]) it[sel].setAttribute('aria-selected', 'false');
      sel = (n + it.length) % it.length; it[sel].setAttribute('aria-selected', 'true'); it[sel].scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', it[sel].id);
    };
    var run = function () {
      var words = fold(inp.value.trim()).split(/\s+/).filter(function (w) { return w.length > 1; });
      lst.textContent = ''; sel = -1; inp.removeAttribute('aria-activedescendant'); msg.textContent = '';
      if (!words.length || !data) return;
      var res = data.map(function (e) {
        var s = 0; for (var i = 0; i < words.length; i++) { var a = e.fh.indexOf(words[i]), b = e.fx.indexOf(words[i]); if (a < 0 && b < 0 && e.fp.indexOf(words[i]) < 0) return null; s += (a === 0 ? 9 : a > 0 ? 6 : 0) + (b >= 0 ? 2 : 0) + (e.n === 1 ? 2 : 0); } return [s, e];
      }).filter(Boolean).sort(function (a, b) { return b[0] - a[0]; });
      var once = {}; res = res.filter(function (x) { var key = x[1].h; if (once[key]) return false; return (once[key] = true); }).slice(0, 9);
      res.forEach(function (x, i) {
        var e = x[1], li = d.createElement('li'), a = d.createElement('a'), h = d.createElement('strong'), sm = d.createElement('small'), sp = d.createElement('span');
        li.id = 'ara-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
        a.href = new URL(e.u, rootUrl).href + (e.n > 1 ? '#:~:text=' + encodeURIComponent(e.h).replace(/-/g, '%2D') : ''); a.tabIndex = -1;
        var at = 0; words.some(function (w) { at = e.fx.indexOf(w); return at >= 0; }); at = Math.max(0, at - 50); if (at) at = e.x.indexOf(' ', at) + 1;
        mark(h, e.h, words); sm.textContent = e.p; if (e.x) mark(sp, (at ? '… ' : '') + e.x.slice(at, at + 150).replace(/\s\S*$/, e.x.length > at + 150 ? '' : '$&').trim() + (e.x.length > at + 150 ? ' …' : ''), words);
        a.append(sm, h, sp); li.append(a); lst.append(li);
      });
      if (res.length) pick(0); else msg.textContent = 'Sonuç bulunamadı. Başka bir sözcük deneyin.';
    };
    var build = function () {
      dlg = d.createElement('dialog'); dlg.className = 'ara'; dlg.setAttribute('aria-label', 'Sitede ara');
      dlg.innerHTML = '<div class="ara-kutu"><div class="ara-ust"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="5"/><path d="m10.6 10.6 4.2 4.2"/></svg><input type="search" role="combobox" aria-expanded="true" aria-controls="ara-liste" aria-autocomplete="list" aria-label="Sitede ara" placeholder="Sitede ara" autocomplete="off" spellcheck="false" enterkeyhint="go"><button type="button" aria-label="Kapat"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.5l11 11M13.5 2.5l-11 11"/></svg></button></div><div class="ara-liste"><p class="ara-durum" role="status"></p><ul class="ara-liste" id="ara-liste" role="listbox" aria-label="Sonuçlar"></ul></div></div>';
      d.body.appendChild(dlg); inp = dlg.querySelector('input'); lst = dlg.querySelector('ul'); msg = dlg.querySelector('.ara-durum');
      inp.addEventListener('input', run);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); pick(sel + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); pick(sel - 1); }
        else if (e.key === 'Enter' && lst.children[sel]) { e.preventDefault(); lst.children[sel].firstChild.click(); }
      });
      lst.addEventListener('click', function (e) { if (e.target.closest('a')) dlg.close(); });
      dlg.querySelector('button').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', function () { root.style.overflow = ''; });
    };
    var openSearch = function () {
      if (nav && nav.classList.contains('open')) setMenu(false);
      if (!dlg) build(); if (dlg.open) return;
      dlg.showModal(); root.style.overflow = 'hidden'; inp.select();
      if (!data) fetch(new URL('assets/arama.json', rootUrl)).then(function (x) { return x.json(); }).then(function (j) { data = j; j.forEach(function (e) { e.fh = fold(e.h); e.fx = fold(e.x); e.fp = fold(e.p); }); run(); }, function () { msg.textContent = 'Arama şu anda yüklenemedi. Sayfayı yenileyip yeniden deneyin.'; });
    };
    opener.addEventListener('click', openSearch);
    d.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
      else if (e.key === '/' && !/INPUT|TEXTAREA/.test(d.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    });
  }
})();

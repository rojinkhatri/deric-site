/* Deric FX (16 Dec 2026, by Dropix): the motion layer for every page. See fx.css for the look.
   Plain script, no build step. Everything checks the visitor's "reduce motion" setting first. */
(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* Buttery scrolling (Lenis) with a mouse wheel; phones keep their own native scroll */
  /* 17 Dec: Lenis is only fetched on mouse devices (phones never used it), pinned + checked with SRI */
  var lenis = null;
  if (!calm && mouse) {
    var ls = document.createElement('script');
    ls.src = 'https://unpkg.com/lenis@1.1.13/dist/lenis.min.js';
    ls.integrity = 'sha384-B2WBjDzEjJpYvhmi2UyEn7rektqkf5suS6sNoyyrf0EBAwBHdkiXxIlU0V5Ru2ed';
    ls.crossOrigin = 'anonymous';
    ls.onload = function () {
      if (!window.Lenis) return;
      lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
      $$('a[href^="#"]').forEach(function (a) { a.addEventListener('click', function (e) { var t = $(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -80 }); } }); });
    };
    document.head.appendChild(ls);
  }
  /* The old "scroll to the waitlist" buttons use scrollIntoView; route them through the smooth scroller too */
  window.fxScrollTo = function (sel) { var t = $(sel); if (!t) { location.href = '/#waitlist'; return; } if (lenis) lenis.scrollTo(t, { offset: -60 }); else t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };

  /* Scroll progress line + pointer light */
  var bar = document.createElement('div'); bar.className = 'fx-progress'; document.body.appendChild(bar);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var max = root.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    fillSteps();
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  if (mouse && !calm) addEventListener('pointermove', function (e) { root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });

  /* Headline: split into letters (screen readers still read the whole line) */
  $$('.hero-h1, .page-hero h1').forEach(function (h) {
    if (calm) return;
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'fx-word'; w.setAttribute('aria-hidden', 'true');
            part.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'fx-ch'; s.style.setProperty('--i', i++); s.textContent = c; w.appendChild(s); });
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.classList.contains('em')) {
          /* the shining word arrives as one piece, so its light sweep stays intact */
          n.classList.add('fx-ch'); n.style.setProperty('--i', i); i += 3; n.setAttribute('aria-hidden', 'true');
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(h);
    h.classList.add('fx-split');
  });

  /* Hero field: points drift on a slow current and lean away from the pointer */
  var hero = $('.hero');
  if (hero && !calm) {
    var cv = document.createElement('canvas'); cv.className = 'fx-field'; cv.setAttribute('aria-hidden', 'true'); hero.prepend(cv);
    var ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W, H, pts = [], px = -9999, py = -9999, visible = true;
    function size() { W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); var n = Math.round(W * H / (mouse ? 9000 : 16000)); /* phones: fewer points */ pts = []; for (var k = 0; k < n; k++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: Math.random() * 1.4 + .4, a: Math.random() * .6 + .2 }); }
    size(); addEventListener('resize', size);
    hero.addEventListener('pointermove', function (e) { var b = hero.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; });
    hero.addEventListener('pointerleave', function () { px = py = -9999; });
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);
    var t0 = performance.now();
    (function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      for (var k = 0; k < pts.length; k++) {
        var p = pts[k];
        var ang = Math.sin(p.x * .004 + t * .25) + Math.cos(p.y * .005 - t * .2);
        p.vx += Math.cos(ang) * .02; p.vy += Math.sin(ang) * .02 - .004;
        var dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < 22000) { var f = (22000 - d2) / 22000; p.vx += dx * f * .012; p.vy += dy * f * .012; }
        p.vx *= .95; p.vy *= .95; p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
        var glow = d2 < 22000 ? .45 : 0;
        ctx.globalAlpha = Math.min(1, p.a + glow);
        ctx.fillStyle = glow ? '#b8ffd0' : '#2ecc5a';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + glow * 1.2, 0, 6.283); ctx.fill();
      }
      /* faint threads between close points near the pointer */
      ctx.globalAlpha = .18; ctx.strokeStyle = '#2ecc5a'; ctx.lineWidth = .6; ctx.beginPath();
      for (var a = 0; a < pts.length; a++) { var A = pts[a]; if ((A.x - px) * (A.x - px) + (A.y - py) * (A.y - py) > 40000) continue; for (var b2 = a + 1; b2 < pts.length; b2++) { var B = pts[b2], ex = A.x - B.x, ey = A.y - B.y; if (ex * ex + ey * ey < 2600) { ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); } } }
      ctx.stroke(); ctx.globalAlpha = 1;
    })(t0);
    requestAnimationFrame(function () { cv.classList.add('on'); });
  }

  /* Magnetic buttons + tap ripple */
  $$('.btn-fill, .btn-line, .nav-btn').forEach(function (btn) {
    if (mouse && !calm) {
      btn.addEventListener('pointermove', function (e) { var b = btn.getBoundingClientRect(); btn.style.setProperty('--tx', ((e.clientX - b.left - b.width / 2) * .18).toFixed(1) + 'px'); btn.style.setProperty('--ty', ((e.clientY - b.top - b.height / 2) * .28).toFixed(1) + 'px'); });
      btn.addEventListener('pointerleave', function () { btn.style.setProperty('--tx', '0px'); btn.style.setProperty('--ty', '0px'); });
    }
    btn.addEventListener('pointerdown', function (e) {
      if (calm) return;
      var b = btn.getBoundingClientRect(), s = Math.max(b.width, b.height) * 2.2, r = document.createElement('span');
      r.className = 'fx-ripple'; r.style.width = r.style.height = s + 'px'; r.style.left = (e.clientX - b.left - s / 2) + 'px'; r.style.top = (e.clientY - b.top - s / 2) + 'px';
      btn.appendChild(r); setTimeout(function () { r.remove(); }, 650);
    });
  });

  /* Tilt + following light on cards, and the phone */
  function tilt(el, max) {
    if (!mouse || calm) return;
    el.addEventListener('pointermove', function (e) {
      var b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      el.style.setProperty('--ry', ((x - .5) * max).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * max).toFixed(2) + 'deg');
      el.style.setProperty('--cx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--cy', (y * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
  }
  $$('.why-card, .pay-card, .slider-card').forEach(function (c) { tilt(c, 10); });
  var phone = $('#phone'); if (phone) tilt(phone, 22);

  /* Reveal: headings, subs, cards and blocks wipe up as they arrive */
  if (!calm && 'IntersectionObserver' in window) {
    var items = $$('section .tag, section h2, section .sub, .slider-card, .pay-card, .phone-wrap, .why-card, .faq-item, .legal h2, .content h2, .form-wrap');
    var ioR = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fx-in'); ioR.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight * .9) return; /* already on screen: never hide it */
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--rd', Math.min(sib, 6) * 70 + 'ms');
      el.classList.add('fx-reveal'); ioR.observe(el);
    });
  }

  /* Steps: fill each connecting line as it passes the middle of the screen, light the number */
  var steps = $$('.step');
  function fillSteps() {
    var mid = innerHeight * .55;
    steps.forEach(function (s) {
      var ln = $('.step-ln', s), b = s.getBoundingClientRect();
      if (ln) { var f = (mid - b.top) / Math.max(1, b.height); ln.style.setProperty('--fill', Math.max(0, Math.min(1, f)).toFixed(3)); }
      s.classList.toggle('fx-lit', b.top < mid);
    });
  }
  fillSteps();

  /* Money: numbers roll to their new value and bump when the slider moves */
  if (typeof window.updateMoney === 'function') {
    var shown = {};
    var roll = function (id, to, prefix, suffixHTML) {
      var el = document.getElementById(id); if (!el) return;
      var from = shown[id] == null ? to : shown[id]; shown[id] = to;
      if (calm || from === to) { el.innerHTML = prefix + to.toFixed(id === 'sval' ? 0 : 2) + (suffixHTML || ''); return; }
      var t0 = performance.now(), d = 420;
      (function f(now) { var t = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - t, 3), v = from + (to - from) * e; el.innerHTML = prefix + v.toFixed(id === 'sval' ? 0 : 2) + (suffixHTML || ''); if (t < 1) requestAnimationFrame(f); })(t0);
      el.classList.remove('fx-bump'); void el.offsetWidth; el.classList.add('fx-bump');
    };
    window.updateMoney = function (v) {
      var n = parseInt(v, 10);
      roll('sval', n, '$', ' <span>/ month</span>');
      roll('pa50', n * .4, '$'); roll('pa75', n * .7, '$'); roll('pa100', n * 2, '$');
    };
    window.updateMoney(($('#mslider') || {}).value || 25);
  }

  /* Pointer: a dot and a ring that grows over anything you can click */
  if (mouse && !calm) {
    var dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'fx-cursor'; ring.className = 'fx-ring'; document.body.append(dot, ring);
    var rx = 0, ry = 0, mx = -100, my = -100;
    addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)'; ring.classList.toggle('fx-hot', !!e.target.closest('a, button, input, .why-card, .pay-card, .faq-q')); }, { passive: true });
    (function follow() { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)'; requestAnimationFrame(follow); })();
  }
})();

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- cursor ---------- */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.body.classList.add('has-cursor');
    const dot = $('#cursor-dot'), ring = $('#cursor-ring');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
    const hot = 'a,button,summary,.chip,.card,.model,.row-item,input,textarea,[data-scramble]';
    addEventListener('pointerover', e => { if (e.target.closest(hot)) document.body.classList.add('hot'); });
    addEventListener('pointerout', e => { if (e.target.closest(hot)) document.body.classList.remove('hot'); });
    (function loop() {
      rx = lerp(rx, mx, .16); ry = lerp(ry, my, .16);
      if (dot) dot.style.transform = `translate3d(${mx - 2.5}px,${my - 2.5}px,0)`;
      if (ring) ring.style.transform = `translate3d(${rx - 18}px,${ry - 18}px,0)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- scroll progress / nav / to-top / parallax ---------- */
  const nav = $('#nav'), bar = $('#progress'), top = $('#to-top');
  let lastY = 0;
  function onScroll() {
    const y = scrollY, doc = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.width = (doc > 0 ? (y / doc) * 100 : 0) + '%';
    if (nav) nav.classList.toggle('small', y > 60);
    if (top) top.classList.toggle('show', y > 600);
    if (!reduce) {
      $$('.orb').forEach((o, i) => { o.style.transform = `translateY(${y * (.045 + i * .02)}px)`; });
    }
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (top) top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- mobile menu + active link ---------- */
  const burger = $('#burger'), links = $('#nav-links');
  if (burger && links) burger.addEventListener('click', () => { const open = links.classList.toggle('open'); burger.setAttribute('aria-expanded', String(open)); });

  /* ---------- feature menu with per-feature panels ---------- */
  const features = $('#nav-features'), featureOpener = $('#feature-opener'), featureClose = $('#feature-close');
  const closeMenu = () => {
    if (links) links.classList.remove('open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    if (features) features.classList.remove('show');
    if (featureOpener) featureOpener.setAttribute('aria-expanded', 'false');
  };
  function setFeature(name) {
    $$('.feature-tab').forEach(t => {
      const on = t.dataset.feature === name;
      t.classList.toggle('selected', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    $$('.feature-panel').forEach(p => {
      const on = p.dataset.panel === name;
      p.classList.toggle('active', on);
      if (on) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    });
    try { localStorage.setItem('neura-feature', name); } catch (e) {}
  }
  const tabs = $$('.feature-tab');
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setFeature(t.dataset.feature));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); setFeature(next.dataset.feature);
    });
  });
  if (featureOpener && features) featureOpener.addEventListener('click', () => {
    const open = !features.classList.contains('show');
    features.classList.toggle('show', open);
    featureOpener.setAttribute('aria-expanded', String(open));
  });
  if (featureClose) featureClose.addEventListener('click', closeMenu);
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  let savedFeature = null;
  try { savedFeature = localStorage.getItem('neura-feature'); } catch (e) {}
  if (savedFeature && tabs.some(t => t.dataset.feature === savedFeature)) setFeature(savedFeature);
  else setFeature('dahl');

  const here = location.pathname.replace(/\/$/, '') || '/';
  $$('.nav-links a').forEach(a => {
    const h = a.getAttribute('href').replace(/\/$/, '') || '/';
    if (h === here) a.classList.add('active');
    a.addEventListener('click', () => links && links.classList.remove('open'));
  });

  /* ---------- page transition ---------- */
  $$('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank') return;
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => location.href = url.href, reduce ? 0 : 540);
    });
  });
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });

  /* ---------- reveal on scroll ---------- */
  const revealables = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    revealables.forEach(el => io.observe(el));
  } else revealables.forEach(el => el.classList.add('in'));

  /* stagger children of grids */
  $$('.bento,.model-grid,.stats,.rows,.footer-grid').forEach(g => {
    $$(':scope > *', g).forEach((el, i) => { if (el.classList.contains('reveal')) el.style.setProperty('--d', (i % 6) * 90 + 'ms'); });
  });

  /* ---------- counters ---------- */
  const counters = $$('[data-count]');
  const runCount = el => {
    const target = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '', dec = (el.dataset.dec || '0');
    const dur = 1700, t0 = performance.now();
    const step = now => {
      const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (target * e).toFixed(dec) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(es => es.forEach(x => {
      if (x.isIntersecting) { runCount(x.target); cio.unobserve(x.target); }
    }), { threshold: .5 });
    counters.forEach(c => cio.observe(c));
  } else counters.forEach(runCount);

  /* ---------- 3D tilt + spotlight ---------- */
  if (!reduce && matchMedia('(hover:hover)').matches) {
    $$('.card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', ((.5 - py) * 9).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((px - .5) * 11).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      });
    });
    /* magnetic buttons */
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .14}px,${(e.clientY - r.top - r.height / 2) * .18}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- scramble text ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*@';
  $$('[data-scramble]').forEach(el => {
    const real = el.textContent;
    el.addEventListener('pointerenter', () => {
      if (reduce) return;
      let i = 0;
      const int = setInterval(() => {
        el.textContent = real.split('').map((c, j) => (j < i ? c : glyphs[Math.floor(Math.random() * glyphs.length)])).join('');
        if (i++ >= real.length) { clearInterval(int); el.textContent = real; }
      }, 28);
    });
  });

  /* ---------- neural canvas ---------- */
  const canvas = $('#neural');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = Math.min(devicePixelRatio || 1, 2), nodes = [], raf;
    const mouse = { x: -999, y: -999 };
    function size() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = clamp(Math.floor(w * h / 22000), lowPower ? 14 : 26, lowPower ? 32 : 88);
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
        r: Math.random() * 1.5 + .6
      }));
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const p of nodes) {
        if (!reduce) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 18000 && d2 > 1) { p.x += dx * .006; p.y += dy * .006; }
        }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(216,184,120,.75)'; ctx.fill();
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
          if (d < 132) {
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${Math.random() > .5 ? '216,184,120' : '121,228,221'},${(1 - d / 132) * .20})`;
            ctx.lineWidth = .7; ctx.stroke();
          }
        }
      }
      if (!reduce && !lowPower) raf = requestAnimationFrame(frame);
    }
    addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (reduce) frame(); }, 180); });
    size(); frame();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf); else if (!reduce && !lowPower) frame();
    });
  }

  /* ---------- model filters and search ---------- */
  const modelGrid = $('#model-grid');
  const searchInput = $('#feature-search'), searchForm = $('#feature-search-form');
  let modelQuery = '';
  function applyModelFilters() {
    if (!modelGrid) return;
    const active = $('.chip.active');
    const f = active ? active.dataset.filter : 'all';
    const q = modelQuery.trim().toLowerCase();
    let shown = 0;
    $$('.model', modelGrid).forEach(m => {
      const cats = (m.dataset.cat || '').split(/\s+/).filter(Boolean);
      const text = m.textContent.toLowerCase();
      const ok = (f === 'all' || cats.includes(f)) && (!q || text.includes(q));
      m.classList.toggle('hidden', !ok);
      if (ok) shown++;
    });
    if (q) say(shown + ' model cocok untuk "' + modelQuery + '".');
  }
  $$('.chips').forEach(group => {
    $$('.chip', group).forEach(chip => chip.addEventListener('click', () => {
      $$('.chip', group).forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      applyModelFilters();
    }));
  });
  if (searchInput) {
    const params = new URLSearchParams(location.search);
    modelQuery = params.get('q') || '';
    searchInput.value = modelQuery;
    searchInput.addEventListener('input', () => { modelQuery = searchInput.value; applyModelFilters(); });
  }
  if (searchForm) searchForm.addEventListener('submit', e => {
    e.preventDefault();
    modelQuery = searchInput ? searchInput.value : '';
    if (modelGrid) { applyModelFilters(); closeMenu(); }
    else { location.href = '/models?q=' + encodeURIComponent(modelQuery); }
  });
  applyModelFilters();

  /* ---------- timeline fill ---------- */
  const tl = $('.timeline'), tlfill = $('.timeline-fill');
  if (tl && tlfill && 'IntersectionObserver' in window) {
    const tio = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { tlfill.style.height = '100%'; tlfill.style.transitionDuration = '2.2s'; tio.disconnect(); } }), { threshold: .2 });
    tio.observe(tl);
    const iio = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); iio.unobserve(x.target); } }), { threshold: .35 });
    $$('.tl-item').forEach(i => iio.observe(i));
  }

  /* ---------- bars in view ---------- */
  if ('IntersectionObserver' in window) {
    const bio = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); bio.unobserve(x.target); } }), { threshold: .3 });
    $$('.model').forEach(m => bio.observe(m));
  } else $$('.model').forEach(m => m.classList.add('in'));

  /* ---------- accordion single open ---------- */
  $$('.acc').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) $$('.acc').forEach(o => { if (o !== d) o.open = false; });
  }));

  /* ---------- contact form (demo) ---------- */
  const form = $('#contact-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const msg = $('#form-msg');
    if (msg) msg.textContent = '✦ PESAN TEREKAM — terima kasih. Kami akan menjawab dari gerbang NEURA.';
    form.reset();
  });

  /* ---------- year ---------- */
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
})();

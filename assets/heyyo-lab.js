(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* copy code blocks */
  const toast = $('#lab-toast');
  let toastTimer;
  function notify(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }
  $$('.lab-copy').forEach(btn => btn.addEventListener('click', async () => {
    const box = btn.closest('.lab-code');
    const code = box ? $('pre', box) : null;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.innerText);
      notify('Tersalin ke clipboard');
    } catch (e) {
      try {
        const r = document.createRange();
        r.selectNodeContents(code);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        const ok = document.execCommand('copy');
        notify(ok ? 'Tersalin ke clipboard' : 'Pilih teks lalu salin manual');
      } catch (_) {
        notify('Pilih teks lalu salin manual');
      }
    }
  }));

  /* scroll spy */
  const links = $$('.lab-toc a[href^="#"]');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    sections.forEach(s => io.observe(s));
  }

  /* smooth scroll with sticky offset */
  links.forEach(a => a.addEventListener('click', e => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    links.forEach(x => x.classList.toggle('active', x === a));
    window.scrollTo({ top: target.getBoundingClientRect().top + scrollY - 88, behavior: 'auto' });
    history.replaceState(null, '', a.getAttribute('href'));
  }));
})();

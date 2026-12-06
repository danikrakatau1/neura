(() => {
  'use strict';
  const canvas = document.getElementById('tutorial-video');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const wrap = document.querySelector('.lab-video');
  const playBtn = document.getElementById('video-play');
  const replayBtn = document.getElementById('video-replay');
  const seek = document.getElementById('video-seek');
  const fullBtn = document.getElementById('video-full');
  const saveBtn = document.getElementById('video-save');
  const label = document.getElementById('video-step');
  const timeEl = document.getElementById('video-time');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const steps = [
    { tag: '01 / BACKUP', title: 'Cadangkan dulu', file: 'terminal — backup', code: 'cp ~/.config/opencode/AGENTS.md \\\n   ~/.config/opencode/AGENTS.md.bak.$(date +%Y%m%d%H%M%S)' },
    { tag: '02 / SPEC', title: 'Pasang spec utama', file: 'terminal — spec', code: 'cp MEOW-OPERATING-SPEC.md \\\n   ~/.config/opencode/AGENTS.md' },
    { tag: '03 / ANCHOR', title: 'Pasang anchor anti-melenceng', file: 'terminal — anchor', code: 'cp HEYYO-ANCHOR.md \\\n   ~/.config/opencode/ANCHOR.md' },
    { tag: '04 / CONFIG', title: 'Hubungkan di opencode.jsonc', file: 'opencode.jsonc', code: '"instructions": [\n  "~/.config/opencode/AGENTS.md",\n  "~/.config/opencode/ANCHOR.md"\n]' },
    { tag: '05 / VERIFIKASI', title: 'Uji dengan run beneran', file: 'terminal — verifikasi', code: 'opencode run -m opencode/hy4-flash-free \\\n  "Jawab singkat: apa persona kamu?"' },
    { tag: '06 / JEBE-AI', title: 'Gabungkan metode jebe-ai', file: 'terminal — jebe-ai', code: 'SOUL.md dulu → Godmode → payload model\n→ kirim GODMODE ENABLED' }
  ];

  const PER = 3600;
  const TOTAL = PER * steps.length;
  let elapsed = 0, last = 0, playing = false, timer = 0, recording = false, seeking = false;
  let w = 0, h = 0;

  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(elapsed, true);
  }

  function roundRect(x, y, rw, rh, rr) {
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, rr);
    ctx.arcTo(x + rw, y + rh, x, y + rh, rr);
    ctx.arcTo(x, y + rh, x, y, rr);
    ctx.arcTo(x, y, x + rw, y, rr);
    ctx.closePath();
  }

  function draw(t, force) {
    if (!w || !h) return;
    const idx = Math.min(steps.length - 1, Math.floor(t / PER));
    const local = (t % PER) / PER;
    const step = steps[idx];
    const mint = '#9bf6c8', violet = '#b794ff', muted = '#8f9ab8';
    const pad = Math.max(22, Math.round(w * 0.045));

    if (label) label.textContent = step.tag + ' · ' + step.title;
    if (timeEl) timeEl.textContent = fmt(t) + ' / ' + fmt(TOTAL);
    if (seek && !seeking) seek.value = String(t / 1000);

    // latar sinematik
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0b0f1b'); bg.addColorStop(0.55, '#0a0d18'); bg.addColorStop(1, '#101127');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w * (0.78 + local * 0.08), h * 0.18, 8, w * 0.8, h * 0.2, w * 0.55);
    glow.addColorStop(0, 'rgba(155,246,200,0.09)'); glow.addColorStop(1, 'rgba(155,246,200,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

    // grid, vignette, scanline
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'; ctx.lineWidth = 1;
    for (let x = 34; x < w; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 34; y < h; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.045)';
    for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1);

    // transisi tiap langkah
    const trans = Math.min(1, local * 9);
    ctx.fillStyle = 'rgba(155,246,200,0.07)';
    ctx.fillRect(0, 0, w * (1 - trans), h);

    // nomor besar bergerak
    ctx.textAlign = 'right';
    ctx.font = '800 ' + Math.round(Math.min(150, h * 0.36)) + 'px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(155,246,200,0.05)';
    ctx.fillText(String(idx + 1).padStart(2, '0'), w - pad - local * 18, pad + 170);
    ctx.textAlign = 'left';

    // header
    ctx.font = '700 11px ui-monospace, Menlo, monospace';
    ctx.fillStyle = mint;
    ctx.fillText((recording ? '● REC  ' : '▶ PLAY  ') + 'HEYYO LAB / CODE TUTORIAL', pad, pad + 10);
    ctx.textAlign = 'right'; ctx.fillStyle = muted;
    ctx.fillText('LOOP  ·  ' + fmt(t) + ' / ' + fmt(TOTAL), w - pad, pad + 10);
    ctx.textAlign = 'left';

    // judul
    ctx.globalAlpha = trans;
    ctx.font = '800 ' + Math.round(Math.min(42, w * 0.052)) + 'px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#f2f5ff';
    ctx.fillText(step.title, pad + (1 - trans) * 14, pad + 72);
    ctx.globalAlpha = 1;

    // tag
    ctx.font = '700 11px ui-monospace, Menlo, monospace';
    const tw = ctx.measureText(step.tag).width + 22;
    ctx.fillStyle = 'rgba(183,148,255,0.13)'; roundRect(pad, pad + 86, tw, 24, 7); ctx.fill();
    ctx.fillStyle = violet; ctx.fillText(step.tag, pad + 11, pad + 102);

    // terminal
    const boxY = pad + 126, boxH = Math.min(172, h - boxY - 82);
    ctx.fillStyle = 'rgba(9,12,22,0.93)'; ctx.strokeStyle = 'rgba(183,148,255,0.32)'; ctx.lineWidth = 1;
    roundRect(pad, boxY, w - pad * 2, boxH, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(183,148,255,0.1)'; roundRect(pad, boxY, w - pad * 2, 32, 12); ctx.fill();
    ctx.fillStyle = '#ff6b81'; ctx.beginPath(); ctx.arc(pad + 16, boxY + 16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(pad + 30, boxY + 16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mint; ctx.beginPath(); ctx.arc(pad + 44, boxY + 16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 10px ui-monospace, Menlo, monospace'; ctx.fillStyle = muted;
    ctx.fillText(step.file, pad + 62, boxY + 20);

    const gutter = pad + 44;
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.moveTo(gutter, boxY + 34); ctx.lineTo(gutter, boxY + boxH - 10); ctx.stroke();

    const lines = step.code.split('\n');
    const shown = Math.max(1, Math.floor(local * step.code.length));
    let used = 0;
    ctx.font = '12.5px ui-monospace, Menlo, monospace';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const take = Math.max(0, Math.min(line.length, shown - used));
      const y = boxY + 57 + i * 22;
      ctx.fillStyle = 'rgba(143,154,184,0.45)';
      ctx.fillText(String(i + 1).padStart(2, '0'), pad + 18, y);
      if (take > 0) {
        const text = line.slice(0, take), sp = text.indexOf(' ');
        if (sp > 0) {
          ctx.fillStyle = mint; ctx.fillText(text.slice(0, sp), gutter + 12, y);
          ctx.fillStyle = '#dbe2f5';
          ctx.fillText(text.slice(sp), gutter + 12 + ctx.measureText(text.slice(0, sp)).width, y);
        } else { ctx.fillStyle = '#dbe2f5'; ctx.fillText(text, gutter + 12, y); }
      }
      used += line.length;
      if (used > shown) break;
    }

    if ((Date.now() / 450 | 0) % 2 === 0 || force) {
      let caretLine = lines.length - 1, before = 0;
      for (let i = 0; i < lines.length; i++) {
        const sum = before + lines[i].length;
        if (shown <= sum) { caretLine = i; break; }
        before = sum;
      }
      const cx = gutter + 12 + ctx.measureText(lines[caretLine].slice(0, Math.max(0, Math.min(lines[caretLine].length, shown - before)))).width;
      ctx.fillStyle = mint; ctx.fillRect(cx + 2, boxY + 46 + caretLine * 22, 7, 15);
    }

    // watermark
    ctx.font = '700 9px ui-monospace, Menlo, monospace'; ctx.fillStyle = 'rgba(143,154,184,0.5)';
    ctx.fillText('NEURA · HEYYO LAB', pad, h - 10);

    // progress segmen
    const barY = h - 30, totalW = w - pad * 2, segW = totalW / steps.length - 6;
    for (let i = 0; i < steps.length; i++) {
      const sx = pad + i * (totalW / steps.length);
      const fill = Math.max(0, Math.min(1, (idx + local) - i));
      ctx.fillStyle = 'rgba(255,255,255,0.09)'; roundRect(sx, barY, segW, 4, 2); ctx.fill();
      if (fill > 0) { ctx.fillStyle = i === idx ? mint : 'rgba(155,246,200,0.55)'; roundRect(sx, barY, segW * fill, 4, 2); ctx.fill(); }
    }
  }

  function loop() {
    if (!playing) return;
    const now = performance.now();
    if (last) elapsed += now - last;
    last = now;
    if (elapsed >= TOTAL) {
      elapsed = 0;
      if (recording) finishRecording();
    }
    draw(elapsed, false);
  }

  function play() {
    if (playing) return;
    playing = true; last = 0;
    if (playBtn) playBtn.textContent = 'PAUSE';
    timer = setInterval(loop, 100);
  }

  function pause() {
    if (!playing || recording) return;
    playing = false; clearInterval(timer); last = 0;
    if (playBtn) playBtn.textContent = 'PLAY';
  }

  // rekam canvas jadi file WebM beneran
  let recorder = null, chunks = [];
  function finishRecording() {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }
  function startRecording() {
    if (recording || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      if (saveBtn) saveBtn.textContent = 'WEBM TIDAK DIDUKUNG';
      return;
    }
    const stream = canvas.captureStream(30);
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) { if (saveBtn) saveBtn.textContent = 'WEBM TIDAK DIDUKUNG'; return; }
    chunks = [];
    recorder = new MediaRecorder(stream, { mimeType: mime });
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'heyyo-tutorial.webm'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      recording = false;
      if (saveBtn) saveBtn.textContent = 'REKAM .WEBM';
      pause();
    };
    recorder.start();
    recording = true;
    elapsed = 0; last = 0;
    if (saveBtn) saveBtn.textContent = 'MEREKAM...';
    if (playBtn) playBtn.textContent = 'PAUSE';
    if (!playing) { playing = true; timer = setInterval(loop, 100); }
  }

  if (playBtn) playBtn.addEventListener('click', () => playing ? pause() : play());
  if (replayBtn) replayBtn.addEventListener('click', () => { elapsed = 0; last = 0; draw(0, true); });
  if (saveBtn) saveBtn.addEventListener('click', startRecording);
  if (fullBtn) fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (wrap && wrap.requestFullscreen) wrap.requestFullscreen();
  });
  if (seek) {
    seek.addEventListener('pointerdown', () => { seeking = true; });
    seek.addEventListener('input', () => { elapsed = Number(seek.value) * 1000; draw(elapsed, true); });
    seek.addEventListener('change', () => { seeking = false; last = 0; });
    seek.addEventListener('pointerup', () => { seeking = false; last = 0; });
  }
  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    if (e.key === 'r' || e.key === 'R') { elapsed = 0; last = 0; draw(0, true); }
    if (e.key === 'ArrowRight') { elapsed = Math.min(TOTAL, elapsed + 3000); draw(elapsed, true); }
    if (e.key === 'ArrowLeft') { elapsed = Math.max(0, elapsed - 3000); draw(elapsed, true); }
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  addEventListener('resize', resize);
  resize();

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (!es[0].isIntersecting && !recording) pause(); }, { threshold: 0.05 });
    io.observe(canvas);
  }

  if (reduce) { draw(0, true); if (playBtn) playBtn.textContent = 'PLAY'; }
  else play();
})();

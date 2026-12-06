(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const known = ['removebg', 'generate', 'videodownload', 'video', 'desktop', 'files', 'image', 'pdf', 'vault'];
  const page = Array.from(document.body.classList).find(c => c.startsWith('tool-') && known.includes(c.slice(5)));
  if (!page) return;
  let tool = page.slice(5);
  if (tool === 'videodownload') tool = 'video';

  function status(msg, kind = '') {
    const el = $('#tool-status');
    if (!el) return;
    el.textContent = msg;
    el.className = 'tool-status ' + kind;
  }
  function show(id) { const el = $('#' + id); if (el) el.classList.add('active'); }
  function hide(id) { const el = $('#' + id); if (el) el.classList.remove('active'); }
  async function api(path, options = {}) {
    const res = await fetch(path, { ...options, headers: { ...(options.headers || {}) } });
    const type = res.headers.get('content-type') || '';
    if (!res.ok) {
      let msg = 'Permintaan gagal.';
      if (type.includes('json')) { const j = await res.json(); msg = j.error || msg; }
      throw new Error(msg);
    }
    return type.includes('json') ? res.json() : res.blob();
  }
  async function copy(text, button) {
    try {
      await navigator.clipboard.writeText(text);
      if (button) { const old = button.textContent; button.textContent = 'Tersalin'; setTimeout(() => button.textContent = old, 1400); }
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); if (button) button.textContent = 'Tersalin'; } catch (err) {}
      ta.remove();
    }
  }
  function esc(v) {
    return String(v).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  }
  function fmtSize(n) {
    if (!n) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }

  /* removebg */
  if (tool === 'removebg') {
    const input = $('#bg-file'), zone = $('#dropzone'), before = $('#bg-before'), after = $('#bg-after');
    const btn = $('#bg-run'), dl = $('#bg-download'), scan = $('#scanline'), meta = $('#bg-meta');
    let file = null, outUrl = '', inUrl = '';
    function pick(f) {
      if (!f || !f.type.startsWith('image/')) { status('Pilih berkas gambar.', 'error'); return; }
      if (f.size > 25 * 1024 * 1024) { status('Ukuran maksimal 25 MB.', 'error'); return; }
      file = f;
      if (inUrl) URL.revokeObjectURL(inUrl);
      inUrl = URL.createObjectURL(f);
      before.src = inUrl; before.alt = 'Pratinjau gambar asli: ' + f.name;
      $('#bg-preview').classList.add('active');
      $('#bg-empty').classList.remove('active');
      if (outUrl) { URL.revokeObjectURL(outUrl); outUrl = ''; after.removeAttribute('src'); $('#bg-result').classList.remove('active'); }
      btn.disabled = false;
      meta.textContent = f.name + ', ' + fmtSize(f.size);
      status('Gambar siap diproses.', 'ok');
    }
    if (input) input.addEventListener('change', () => pick(input.files[0]));
    if (zone) {
      zone.addEventListener('click', () => input.click());
      zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
      ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.style.borderColor = 'var(--accent)'; }));
      ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.style.borderColor = ''; }));
      zone.addEventListener('drop', e => pick(e.dataTransfer.files[0]));
    }
    if (btn) btn.addEventListener('click', async () => {
      if (!file) return;
      btn.disabled = true; scan.classList.add('on');
      status('Memproses gambar, mohon tunggu.');
      const fd = new FormData(); fd.append('image', file);
      try {
        const blob = await api('/api/removebg', { method: 'POST', body: fd });
        if (outUrl) URL.revokeObjectURL(outUrl);
        outUrl = URL.createObjectURL(blob);
        after.src = outUrl; after.alt = 'Hasil gambar tanpa latar';
        $('#bg-result').classList.add('active');
        dl.href = outUrl; dl.removeAttribute('aria-hidden');
        status('Selesai. Hasil siap dilihat dan diunduh.', 'ok');
      } catch (e) { status(e.message, 'error'); }
      finally { btn.disabled = false; scan.classList.remove('on'); }
    });
  }

  /* generate */
  if (tool === 'generate') {
    const btn = $('#gen-run'), label = $('#gen-label'), result = $('#gen-result'), list = $('#gen-list');
    const steps = $$('.pipe span');
    function render(d) {
      $('#gen-name').textContent = d.name;
      $('#gen-host').textContent = d.host + ':' + d.port;
      $('#gen-user').textContent = d.user;
      $('#gen-password').textContent = d.password;
      $('#gen-ssh').textContent = d.ssh;
      result.classList.add('active');
      status('Container dibuat. Gunakan perintah SSH di bawah.', 'ok');
    }
    async function loadList() {
      try {
        const j = await api('/api/generate/list');
        list.innerHTML = '';
        if (!j.items.length) { list.innerHTML = '<li><span class="dim">Belum ada container.</span></li>'; return; }
        j.items.forEach(it => {
          const li = document.createElement('li');
          li.innerHTML = '<span>' + esc(it.name) + '<br><span class="dim">' + esc(it.ports) + '</span></span>';
          const b = document.createElement('button');
          b.className = 'mini-btn'; b.textContent = 'Hentikan';
          b.addEventListener('click', async () => {
            try { await api('/api/generate/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: it.name }) }); status('Container dihentikan.', 'ok'); loadList(); }
            catch (e) { status(e.message, 'error'); }
          });
          li.appendChild(b); list.appendChild(li);
        });
      } catch (e) { status(e.message, 'error'); }
    }
    if (btn) btn.addEventListener('click', async () => {
      btn.disabled = true; steps.forEach((s, i) => setTimeout(() => { steps.forEach(x => x.classList.remove('on')); s.classList.add('on'); }, i * 420));
      status('Membuat container dan menyiapkan SSH.');
      try {
        const d = await api('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: label.value || 'node' }) });
        steps.forEach(s => { s.classList.remove('on'); s.classList.add('done'); });
        render(d); loadList();
      } catch (e) { status(e.message, 'error'); steps.forEach(s => s.classList.remove('on')); }
      finally { btn.disabled = false; }
    });
    $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy($('#' + b.dataset.copy).textContent, b)));
    if (list) loadList();
  }

  /* videodownload */
  if (tool === 'video') {
    const btn = $('#vid-run'), url = $('#vid-url'), bar = $('#vid-progress'), result = $('#vid-result'), list = $('#vid-list');
    let timer = null;
    async function loadList() {
      try {
        const j = await api('/api/videodownload/list');
        list.innerHTML = '';
        if (!j.items.length) { list.innerHTML = '<li><span class="dim">Belum ada berkas.</span></li>'; return; }
        j.items.forEach(it => {
          const li = document.createElement('li');
          li.innerHTML = '<a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.name) + '</a><span class="file-size">' + fmtSize(it.size) + '</span>';
          const b = document.createElement('button'); b.className = 'mini-btn'; b.textContent = 'Hapus';
          b.addEventListener('click', async () => {
            try { await api('/api/videodownload/' + encodeURIComponent(it.name), { method: 'DELETE' }); status('Berkas dihapus.', 'ok'); loadList(); }
            catch (e) { status(e.message, 'error'); }
          });
          li.appendChild(b); list.appendChild(li);
        });
      } catch (e) { status(e.message, 'error'); }
    }
    async function poll(id) {
      try {
        const j = await api('/api/videodownload/status?id=' + encodeURIComponent(id));
        if (j.state === 'done') {
          clearInterval(timer); bar.classList.remove('busy'); bar.querySelector('i').style.width = '100%';
          $('#vid-name').textContent = j.filename; $('#vid-size').textContent = fmtSize(j.size);
          $('#vid-link').href = j.url;
          result.classList.add('active'); status('Unduhan selesai. Berkas tersimpan di VPS.', 'ok'); loadList(); btn.disabled = false;
        } else if (j.state === 'error') {
          clearInterval(timer); bar.classList.remove('busy'); status(j.error, 'error'); btn.disabled = false;
        } else status('Mengunduh ke penyimpanan VPS.');
      } catch (e) { clearInterval(timer); bar.classList.remove('busy'); status(e.message, 'error'); btn.disabled = false; }
    }
    if (btn) btn.addEventListener('click', async () => {
      if (!/^https?:\/\//.test(url.value.trim())) { status('Masukkan URL http atau https.', 'error'); return; }
      btn.disabled = true; bar.classList.add('busy'); bar.querySelector('i').style.width = '0'; result.classList.remove('active');
      status('Mengirim tugas unduhan.');
      try {
        const j = await api('/api/videodownload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: url.value.trim() }) });
        status('Tugas diterima. Mengunduh ke VPS.');
        clearInterval(timer); timer = setInterval(() => poll(j.id), 1200);
      } catch (e) { bar.classList.remove('busy'); status(e.message, 'error'); btn.disabled = false; }
    });
    if (list) loadList();
  }

  /* desktop */
  if (tool === 'desktop') {
    const btn = $('#desk-run'), pass = $('#desk-pass'), frame = $('#desk-frame'), idle = $('#desk-idle'), stop = $('#desk-stop');
    if (btn) btn.addEventListener('click', async () => {
      if (pass.value.length < 6) { status('Password minimal 6 karakter.', 'error'); return; }
      btn.disabled = true; status('Menyiapkan desktop dan VNC.');
      try {
        const j = await api('/api/desktop/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pass.value }) });
        const secret = pass.value;
        frame.src = j.url + '#password=' + encodeURIComponent(secret) + '&autoconnect=1';
        frame.classList.add('on'); idle.classList.add('on');
        stop.removeAttribute('disabled');
        status('Desktop tersambung otomatis. Jika noVNC masih meminta kata sandi, gunakan yang sama.', 'ok');
      } catch (e) { status(e.message, 'error'); }
      finally { btn.disabled = false; }
    });
    if (stop) stop.addEventListener('click', async () => {
      try {
        await api('/api/desktop/stop', { method: 'POST' });
        frame.src = 'about:blank'; frame.classList.remove('on'); idle.classList.remove('on');
        stop.setAttribute('disabled', '');
        status('Sesi desktop dihentikan.', 'ok');
      } catch (e) { status(e.message, 'error'); }
    });
    api('/api/desktop/status').then(j => {
      if (j.vnc && j.websockify) status('Layanan VNC aktif. Masukkan password untuk membuka.', 'ok');
    }).catch(() => {});
  }


  /* files */
  if (tool === 'files') {
    const list = $('#files-list'), empty = $('#files-empty');
    let root = 'downloads';
    async function load() {
      try {
        const j = await api('/api/files?root=' + root);
        list.innerHTML = '';
        empty.classList.toggle('active', !j.items.length);
        list.classList.toggle('active', !!j.items.length);
        j.items.forEach(it => {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = it.url; a.target = '_blank'; a.rel = 'noopener';
          a.textContent = it.name;
          const meta = document.createElement('span');
          meta.className = 'file-size';
          meta.textContent = (it.dir ? 'folder' : fmtSize(it.size)) + ' · ' + it.modified.slice(0, 16);
          const copy = document.createElement('button');
          copy.className = 'mini-btn'; copy.textContent = 'Salin';
          copy.addEventListener('click', () => copy(location.origin + it.url, copy));
          const del = document.createElement('button');
          del.className = 'mini-btn'; del.textContent = 'Hapus';
          del.addEventListener('click', async () => {
            try { await api('/api/files/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ root: root, name: it.name }) }); status('Berkas dihapus.', 'ok'); load(); }
            catch (e) { status(e.message, 'error'); }
          });
          li.append(a, meta, copy, del);
          list.appendChild(li);
        });
      } catch (e) { status(e.message, 'error'); }
    }
    $$('.dir-btn').forEach(b => b.addEventListener('click', () => {
      $$('.dir-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); root = b.dataset.root; load();
    }));
    const up = $('#file-upload-btn'), input = $('#file-upload');
    if (up) up.addEventListener('click', async () => {
      const f = input.files[0];
      if (!f) { status('Pilih berkas dulu.', 'error'); return; }
      const fd = new FormData(); fd.append('root', root); fd.append('file', f);
      status('Mengunggah berkas.');
      try { await api('/api/files/upload', { method: 'POST', body: fd }); status('Berkas diunggah.', 'ok'); input.value = ''; load(); }
      catch (e) { status(e.message, 'error'); }
    });
    load();
  }

  /* image */
  if (tool === 'image') {
    const input = $('#img-file'), run = $('#img-run'), before = $('#img-before'), after = $('#img-after');
    let beforeUrl = '';
    if (input) input.addEventListener('change', () => {
      const f = input.files[0];
      if (!f) return;
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      beforeUrl = URL.createObjectURL(f);
      before.src = beforeUrl; before.alt = 'Gambar asli: ' + f.name;
      $('#img-empty').classList.remove('active'); $('#img-stage').classList.add('active'); $('#img-result').classList.remove('active');
      status('Gambar siap diproses.', 'ok');
    });
    if (run) run.addEventListener('click', async () => {
      if (!input.files[0]) { status('Pilih gambar dulu.', 'error'); return; }
      const fd = new FormData();
      fd.append('image', input.files[0]);
      fd.append('width', $('#img-width').value || '0');
      fd.append('format', $('#img-format').value);
      fd.append('quality', $('#img-quality').value || '82');
      run.disabled = true; status('Memproses gambar.');
      try {
        const j = await api('/api/image/process', { method: 'POST', body: fd });
        after.src = j.url; after.alt = 'Hasil optimasi gambar';
        $('#img-size').textContent = fmtSize(j.size);
        $('#img-dim').textContent = j.width + ' x ' + j.height;
        $('#img-link').href = j.url;
        $('#img-result').classList.add('active');
        status('Selesai. Hasil bisa diunduh.', 'ok');
      } catch (e) { status(e.message, 'error'); }
      finally { run.disabled = false; }
    });
  }

  /* pdf */
  if (tool === 'pdf') {
    const action = $('#pdf-action'), run = $('#pdf-run'), input = $('#pdf-files');
    function toggleExtras() {
      const a = action.value;
      $('#pdf-pages').style.display = a === 'extract' ? 'grid' : 'none';
      $('#pdf-end').style.display = a === 'extract' ? 'grid' : 'none';
      $('#pdf-text').style.display = a === 'watermark' ? 'grid' : 'none';
    }
    if (action) { toggleExtras(); action.addEventListener('change', toggleExtras); }
    if (run) run.addEventListener('click', async () => {
      const files = input.files;
      if (!files.length) { status('Pilih berkas PDF dulu.', 'error'); return; }
      const fd = new FormData(); fd.append('action', action.value);
      [...files].forEach(f => fd.append('files', f));
      if (action.value === 'extract') { fd.append('start', $('#pdf-start').value); fd.append('end', $('#pdf-end-n').value); }
      if (action.value === 'watermark') fd.append('text', $('#pdf-mark').value);
      run.disabled = true; status('Memproses PDF.');
      try {
        const j = await api('/api/pdf/work', { method: 'POST', body: fd });
        $('#pdf-name').textContent = j.name; $('#pdf-size').textContent = fmtSize(j.size);
        $('#pdf-link').href = j.url;
        $('#pdf-empty').classList.remove('active'); $('#pdf-result').classList.add('active');
        status('Selesai. PDF siap dibuka.', 'ok');
      } catch (e) { status(e.message, 'error'); }
      finally { run.disabled = false; }
    });
  }

  /* vault */
  if (tool === 'vault') {
    const run = $('#vault-run'), list = $('#vault-list'), empty = $('#vault-empty');
    async function load() {
      try {
        const j = await api('/api/vault/list');
        list.innerHTML = '';
        empty.classList.toggle('active', !j.items.length);
        list.classList.toggle('active', !!j.items.length);
        j.items.forEach(it => {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = '/v/' + it.code; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '/v/' + it.code;
          const meta = document.createElement('span'); meta.className = 'file-size'; meta.textContent = it.kind + ' · ' + (it.locked ? 'terkunci' : 'terbuka') + ' · ' + it.expiry.slice(0, 16);
          const del = document.createElement('button'); del.className = 'mini-btn'; del.textContent = 'Hapus';
          del.addEventListener('click', async () => { try { await api('/api/vault/' + it.code, { method: 'DELETE' }); status('Tautan dihapus.', 'ok'); load(); } catch (e) { status(e.message, 'error'); } });
          li.append(a, meta, del); list.appendChild(li);
        });
      } catch (e) { status(e.message, 'error'); }
    }
    if (run) run.addEventListener('click', async () => {
      const body = {
        kind: $('#vault-kind').value,
        value: $('#vault-value').value.trim(),
        ttl: $('#vault-ttl').value || '24',
        password: $('#vault-pass').value
      };
      if (!body.value) { status('Isi atau URL wajib diisi.', 'error'); return; }
      run.disabled = true; status('Menyimpan ke vault.');
      try {
        const j = await api('/api/vault', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        $('#vault-code').textContent = j.code; $('#vault-url').textContent = location.origin + j.url;
        $('#vault-result').classList.add('active');
        $('#vault-value').value = ''; $('#vault-pass').value = '';
        status('Tersimpan. Salin tautan pendek di bawah.', 'ok'); load();
      } catch (e) { status(e.message, 'error'); }
      finally { run.disabled = false; }
    });
    $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy($('#' + b.dataset.copy).textContent, b)));
    load();
  }
})();

'use strict';
/**
 * Tanda tangan digital.
 * - Digambar di kanvas, lalu DIPANGKAS ke area tinta & DIKECILKAN (maks 260×100 px) sehingga
 *   hasil PNG ±2–6 KB. Ukuran kecil penting: sel Google Sheets dibatasi 50.000 karakter.
 * - Disimpan di perangkat (localStorage) dan ikut dikirim pada setiap kunjungan.
 * - Tanda tangan lama yang terlalu besar otomatis dikecilkan saat halaman dibuka.
 */
(function () {
  const KEY = 'cachedSignature';
  const MAX_W = 260, MAX_H = 100, MAX_LEN = 30000;
  const SIG_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

  const store = {
    get() { try { return localStorage.getItem(KEY) || ''; } catch (_) { return ''; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (_) {} },
    clear() { try { localStorage.removeItem(KEY); } catch (_) {} }
  };

  // Pangkas ke bounding box tinta + skala; tahan terhadap latar transparan maupun putih.
  function compactCanvas(src) {
    const w = src.width, h = src.height;
    const data = src.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const ink = data[i + 3] > 40 && (data[i] + data[i + 1] + data[i + 2]) / 3 < 200;
        if (ink) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    }
    if (x1 < 0) return null;
    const pad = 4;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const sw = x1 - x0 + 1, sh = y1 - y0 + 1;
    let scale = Math.min(1, MAX_W / sw, MAX_H / sh);
    for (let attempt = 0; attempt < 5; attempt++) {
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(sw * scale));
      out.height = Math.max(1, Math.round(sh * scale));
      const c = out.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(src, x0, y0, sw, sh, 0, 0, out.width, out.height);
      const url = out.toDataURL('image/png');
      if (url.length <= MAX_LEN) return url;
      scale *= 0.75;
    }
    return null;
  }

  function loadImage(url) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  }
  // Kecilkan tanda tangan lama yang tersimpan (mis. 800×480 px) agar muat di sel spreadsheet.
  async function normalizeStored() {
    const cur = store.get();
    if (!cur) return;
    if (!SIG_RE.test(cur)) { store.clear(); return; }
    if (cur.length <= MAX_LEN) return;
    try {
      const img = await loadImage(cur);
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      const small = compactCanvas(c);
      if (small) store.set(small); else store.clear();
    } catch (_) { store.clear(); }
  }

  const Pad = {
    overlay: null, canvas: null, ctx: null, placeholder: null,
    drawing: false, last: null, empty: true, resolver: null, ready: false,

    build() {
      if (this.ready) return;
      const ov = document.createElement('div');
      ov.className = 'sig-modal-overlay';
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Tanda tangan digital');
      ov.innerHTML = `
        <div class="sig-modal-card">
          <div class="sig-modal-header">Tanda Tangan Digital</div>
          <div class="sig-canvas-container">
            <canvas id="popupSigCanvas" class="sig-canvas"></canvas>
            <div class="sig-placeholder" id="sigPlaceholder">Gambar tanda tangan Anda di sini</div>
          </div>
          <div class="sig-actions">
            <button type="button" class="btn-clear">Hapus</button>
            <button type="button" class="btn-skip">Lewati</button>
            <button type="button" class="btn-save">Simpan</button>
          </div>
          <div class="sig-hint" id="sigHint">Disimpan di perangkat ini dan dipakai otomatis untuk kunjungan berikutnya.</div>
        </div>`;
      document.body.appendChild(ov);
      this.overlay = ov;
      this.canvas = ov.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.placeholder = ov.querySelector('#sigPlaceholder');

      const c = this.canvas;
      c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (_) {} this.start(e); });
      c.addEventListener('pointermove', e => { if (this.drawing) { e.preventDefault(); this.move(e); } });
      ['pointerup', 'pointercancel'].forEach(ev => c.addEventListener(ev, () => { this.drawing = false; this.last = null; }));
      ov.querySelector('.btn-clear').addEventListener('click', () => this.clear());
      ov.querySelector('.btn-save').addEventListener('click', () => this.save());
      ov.querySelector('.btn-skip').addEventListener('click', () => this.finish({ status: 'skipped' }));
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && this.overlay.classList.contains('active')) this.finish({ status: 'skipped' }); });
      window.addEventListener('resize', () => { if (this.overlay.classList.contains('active') && this.empty) this.size(); });
      this.ready = true;
    },

    size() {
      const r = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.round(r.width * dpr));
      this.canvas.height = Math.max(1, Math.round(r.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.strokeStyle = '#111'; this.ctx.fillStyle = '#111';
      this.ctx.lineWidth = 2.6; this.ctx.lineCap = 'round'; this.ctx.lineJoin = 'round';
      this.empty = true;
      this.placeholder.classList.remove('hidden');
    },
    pos(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; },
    start(e) {
      const p = this.pos(e);
      this.drawing = true; this.last = p; this.empty = false;
      this.placeholder.classList.add('hidden');
      this.ctx.beginPath(); this.ctx.arc(p.x, p.y, 1.3, 0, Math.PI * 2); this.ctx.fill();
    },
    move(e) {
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e];
      for (const ev of evs) {
        const p = this.pos(ev);
        const mid = { x: (this.last.x + p.x) / 2, y: (this.last.y + p.y) / 2 };
        this.ctx.beginPath(); this.ctx.moveTo(this.last.x, this.last.y);
        this.ctx.quadraticCurveTo(this.last.x, this.last.y, mid.x, mid.y); this.ctx.lineTo(p.x, p.y); this.ctx.stroke();
        this.last = p;
      }
    },
    clear() {
      this.ctx.save(); this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); this.ctx.restore();
      this.empty = true; this.placeholder.classList.remove('hidden');
    },
    save() {
      const hint = this.overlay.querySelector('#sigHint');
      if (this.empty) { hint.textContent = 'Gambar tanda tangan dulu ya.'; hint.style.color = 'var(--err)'; return; }
      const url = compactCanvas(this.canvas);
      if (!url) { hint.textContent = 'Tanda tangan terlalu kecil atau terlalu rumit. Coba lagi.'; hint.style.color = 'var(--err)'; return; }
      store.set(url);
      this.finish({ status: 'saved', dataUrl: url });
    },
    finish(result) {
      this.overlay.classList.remove('active');
      const r = this.resolver; this.resolver = null;
      renderCachedBox();
      if (r) r(result);
    },
    // Menampilkan pad dan menunggu pilihan pengguna. Selalu resolve: {status:'saved'|'skipped', dataUrl?}
    request() {
      this.build();
      if (this.resolver) this.finish({ status: 'skipped' });
      const hint = this.overlay.querySelector('#sigHint');
      hint.textContent = 'Disimpan di perangkat ini dan dipakai otomatis untuk kunjungan berikutnya.'; hint.style.color = '';
      this.overlay.classList.add('active');
      requestAnimationFrame(() => this.size());
      return new Promise(res => { this.resolver = res; });
    }
  };

  function renderCachedBox() {
    const box = document.getElementById('cachedSigBox');
    if (!box) return;
    const sig = store.get();
    const img = box.querySelector('img');
    if (sig && SIG_RE.test(sig)) { img.src = sig; box.classList.add('visible'); }
    else { img.removeAttribute('src'); box.classList.remove('visible'); }
  }

  window.SigPad = {
    request: () => Pad.request(),
    getCached: () => { const s = store.get(); return s && SIG_RE.test(s) && s.length <= 45000 ? s : ''; },
    clearCached: () => { store.clear(); renderCachedBox(); },
    refresh: renderCachedBox
  };

  function init() {
    const link = document.querySelector('#cachedSigBox .change-sig-btn');
    if (link) link.addEventListener('click', e => { e.preventDefault(); Pad.request(); });
    normalizeStored().finally(renderCachedBox);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

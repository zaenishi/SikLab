'use strict';
/**
 * Klien jaringan SikLab — dirancang untuk sinyal jelek:
 *  - timeout per permintaan + ulang otomatis (backoff) untuk error jaringan/5xx
 *  - status jaringan (good | slow | offline) disiarkan lewat event "siklab:net"
 *  - Outbox: permintaan penting (akhiri sesi) disimpan di perangkat sampai terkirim
 */
(function () {
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  class ApiError extends Error {
    constructor(message, { status = 0, code = '', retryable = false, data = null } = {}) {
      super(message);
      this.name = 'ApiError';
      this.status = status; this.code = code; this.retryable = retryable; this.data = data;
    }
  }

  // ---------- status jaringan ----------
  const net = { state: navigator.onLine === false ? 'offline' : 'good', since: Date.now() };
  function setNet(state) {
    if (net.state === state) return;
    net.state = state; net.since = Date.now();
    window.dispatchEvent(new CustomEvent('siklab:net', { detail: { state } }));
  }
  window.addEventListener('offline', () => setNet('offline'));
  window.addEventListener('online', () => setNet('good'));

  // ---------- inti permintaan ----------
  async function request(url, opts = {}) {
    const { timeoutMs = 15000, retries = 0, retryDelay = 900, onRetry, method = 'GET', body } = opts;
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      const t0 = performance.now();
      try {
        const init = { method, cache: 'no-store', credentials: 'same-origin', signal: ctrl.signal, headers: {} };
        if (body !== undefined) { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
        const resp = await fetch(url, init);
        const data = await resp.json().catch(() => null);
        const took = performance.now() - t0;
        if (!resp.ok || !data || data.ok === false) {
          const retryable = !data ? resp.status >= 500 || resp.status === 0
            : (data.retry === true || resp.status >= 502 || resp.status === 503 || resp.status === 504);
          throw new ApiError((data && data.error) || `Server membalas HTTP ${resp.status}.`,
            { status: resp.status, code: (data && data.code) || 'HTTP_' + resp.status, retryable, data });
        }
        setNet(took > 5000 || attempt > 0 ? 'slow' : 'good');
        return data;
      } catch (e) {
        if (e instanceof ApiError) lastErr = e;
        else if (e && e.name === 'AbortError') lastErr = new ApiError('Waktu habis — sinyal lemah.', { code: 'TIMEOUT', retryable: true });
        else lastErr = new ApiError('Tidak ada koneksi internet.', { code: 'NETWORK', retryable: true });
        if (lastErr.code === 'NETWORK' || lastErr.code === 'TIMEOUT') setNet(navigator.onLine === false ? 'offline' : 'slow');
        if (!lastErr.retryable || attempt === retries) break;
        if (onRetry) { try { onRetry(attempt + 1, retries, lastErr); } catch (_) {} }
        await sleep(retryDelay * (attempt + 1) + Math.random() * 300);
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr;
  }

  const SikApi = {
    net,
    ApiError,
    request,
    get: (url, opts) => request(url, { ...opts, method: 'GET' }),
    post: (url, body, opts) => request(url, { ...opts, method: 'POST', body })
  };

  // ---------- Outbox: antrean permintaan yang harus sampai ----------
  const KEY = 'siklab_outbox';
  const Outbox = {
    busy: false,
    read() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } },
    write(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-50))); } catch (_) {} },
    size() { return this.read().length; },
    add(url, body) {
      const list = this.read();
      if (!list.some(x => x.url === url && JSON.stringify(x.body) === JSON.stringify(body))) list.push({ url, body, ts: Date.now(), tries: 0 });
      this.write(list);
    },
    async flush() {
      if (this.busy || navigator.onLine === false) return 0;
      this.busy = true;
      let sent = 0;
      try {
        for (const item of this.read()) {
          try {
            await SikApi.post(item.url, item.body, { timeoutMs: 12000, retries: 1 });
            sent++; this.remove(item);
          } catch (e) {
            // sesi tidak ditemukan / data ditolak permanen → buang agar tidak mengulang selamanya
            if (!e.retryable || e.code === 'NOT_FOUND' || Date.now() - item.ts > 3 * 86400000) this.remove(item);
            else break;
          }
        }
      } finally { this.busy = false; }
      if (sent) window.dispatchEvent(new CustomEvent('siklab:outbox', { detail: { sent, left: this.size() } }));
      return sent;
    },
    remove(item) { this.write(this.read().filter(x => !(x.url === item.url && x.ts === item.ts))); }
  };
  window.addEventListener('online', () => Outbox.flush());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Outbox.flush(); });
  setInterval(() => { if (Outbox.size()) Outbox.flush(); }, 20000);
  setTimeout(() => Outbox.flush(), 1500);

  window.SikApi = SikApi;
  window.Outbox = Outbox;
})();

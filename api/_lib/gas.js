'use strict';
const { required } = require('./security');

const sleep = ms => new Promise(r => setTimeout(r, ms));

class GasError extends Error {
  constructor(message, { code = 'UPSTREAM', status = 502, retryable = true } = {}) {
    super(message);
    this.code = code; this.status = status; this.retryable = retryable;
  }
}

/**
 * Panggil Apps Script (selalu POST; secret ada di body, bukan di URL).
 * - timeout per percobaan (agar tidak menggantung saat sinyal/Google lambat)
 * - ulangi otomatis untuk error jaringan/timeout/5xx dan balasan {retry:true}
 */
async function gas(payload, opts = {}) {
  const url = required('GAS_API_URL');
  const secret = required('GAS_GATEWAY_SECRET');
  const timeoutMs = opts.timeoutMs || 12000;
  const retries = opts.retries === undefined ? 1 : opts.retries;
  let lastErr;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...payload, gatewayKey: secret }),
        redirect: 'follow',
        signal: ctrl.signal
      });
      const text = await resp.text();
      if (!resp.ok) throw new GasError(`Apps Script membalas HTTP ${resp.status}.`, { retryable: resp.status >= 500 || resp.status === 429 });
      let data;
      try { data = JSON.parse(text); }
      catch {
        throw new GasError('Apps Script tidak membalas JSON. Periksa deployment Web App (Execute as: Me, Who has access: Anyone) dan pakai URL /exec versi terbaru.',
          { code: 'BAD_RESPONSE', retryable: false });
      }
      if (data && data.ok === false && data.retry && attempt < retries) { await sleep(400 * (attempt + 1)); continue; }
      return data;
    } catch (e) {
      lastErr = e.name === 'AbortError' ? new GasError('Apps Script tidak merespons tepat waktu.', { code: 'TIMEOUT', status: 504 })
        : (e instanceof GasError ? e : new GasError('Tidak dapat menghubungi Apps Script: ' + (e.cause && e.cause.code || e.message)));
      if (!lastErr.retryable || attempt === retries) break;
      await sleep(350 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

module.exports = { gas, GasError };

'use strict';
const { gas } = require('./_lib/gas');
const { ipHash } = require('./_lib/security');
const { method, jsonBody, statusFor, sendGasError } = require('./_lib/http');

const PC_RE = /^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/;
const SID_RE = /^S-[A-Za-z0-9-]{8,80}$/;
const SIG_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_SIG = 45000;

const bad = (res, msg, code = 'VALIDATION') => res.status(400).json({ ok: false, code, error: msg });

module.exports = async (req, res) => {
  if (!method(req, res, ['POST'])) return;
  try {
    const b = jsonBody(req);
    const type = String(b.type || '');
    if (!['start', 'end', 'pc_heartbeat'].includes(type)) return bad(res, 'Jenis request tidak valid.');
    if (!SID_RE.test(String(b.sessionId || ''))) return bad(res, 'ID sesi tidak valid.');

    let payload;

    if (type === 'start') {
      const mode = b.mode === 'representative' ? 'representative' : 'individual';
      const nama = String(b.nama || '').trim();
      const kelas = String(b.kelas || '').trim();
      const tujuan = String(b.tujuan || '').trim();
      if (nama.length < 2 || nama.length > 60) return bad(res, 'Nama harus 2–60 karakter.');
      if (!/^[A-Z0-9 /-]{2,24}$/i.test(kelas)) return bad(res, 'Kelas tidak valid.');
      if (tujuan.length < 2 || tujuan.length > 100) return bad(res, 'Tujuan tidak valid.');

      payload = { type: 'start', sessionId: b.sessionId, mode, nama, kelas, tujuan, ipHash: ipHash(req) };

      if (mode === 'representative') {
        const n = Number(b.jumlahPc);
        if (!Number.isInteger(n) || n < 1) return bad(res, 'Jumlah PC harus bilangan bulat positif.');
        if (n > 44) return bad(res, 'Jumlah PC melebihi kapasitas lab.');
        payload.jumlahPc = n;
      } else {
        if (!PC_RE.test(String(b.pcId || ''))) return bad(res, 'Pilihan PC tidak valid.');
        payload.pcId = b.pcId;
      }

      // Tanda tangan: wajib gambar kecil. Yang tidak valid dibuang (kunjungan tetap tercatat).
      const paraf = String(b.paraf || '');
      if (paraf) {
        if (paraf.length <= MAX_SIG && SIG_RE.test(paraf)) payload.paraf = paraf;
        else payload.parafDropped = true;
      }
    } else if (type === 'end') {
      payload = { type: 'end', sessionId: b.sessionId };
      if (b.selesai) {
        const t = new Date(b.selesai).getTime();
        if (Number.isFinite(t)) payload.selesai = new Date(t).toISOString();
      }
    } else {
      payload = { type: 'pc_heartbeat', sessionId: b.sessionId };
    }

    const data = await gas(payload, { timeoutMs: 13000, retries: 1 });
    if (payload.parafDropped && data && data.ok) data.warn = data.warn || 'paraf_dropped';
    return res.status(statusFor(data)).json(data);
  } catch (e) {
    return sendGasError(res, e);
  }
};

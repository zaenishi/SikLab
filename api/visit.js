const crypto = require('node:crypto');
const { gasPost } = require('./_lib/gas');
const { method, jsonBody } = require('./_lib/http');

const PC_RE = /^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/;
const SID_RE = /^S-[A-Za-z0-9-]{8,80}$/;

module.exports = async (req, res) => {
  if (!method(req, res, ['POST'])) return;
  try {
    const b = jsonBody(req);
    const type = String(b.type || '');
    if (!['start', 'end', 'pc_heartbeat'].includes(type)) {
      return res.status(400).json({ ok: false, error: 'Jenis request tidak valid.' });
    }

    if (type === 'start') {
      const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      const ipHash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 32);
      const limit = await gasPost({ type: 'visit_rate_limit', ipHash });
      if (limit.blocked) return res.status(429).json({ ok: false, error: 'Terlalu banyak pengiriman dari jaringan ini. Coba lagi sebentar.' });

      const mode = String(b.mode || 'individual');
      if (mode !== 'individual' && mode !== 'representative') {
        return res.status(400).json({ ok: false, error: 'Mode kunjungan tidak valid.' });
      }
      if (!SID_RE.test(String(b.sessionId || ''))) {
        return res.status(400).json({ ok: false, error: 'ID sesi tidak valid.' });
      }
      if (String(b.nama || '').trim().length < 2 || String(b.nama || '').length > 60) {
        return res.status(400).json({ ok: false, error: 'Nama harus 2–60 karakter.' });
      }
      if (!/^[A-Z0-9 /-]{2,24}$/i.test(String(b.kelas || ''))) {
        return res.status(400).json({ ok: false, error: 'Kelas tidak valid.' });
      }
      if (String(b.tujuan || '').trim().length < 2 || String(b.tujuan || '').length > 100) {
        return res.status(400).json({ ok: false, error: 'Tujuan tidak valid.' });
      }

      if (mode === 'representative') {
        const jumlahPc = Number(b.jumlahPc);
        if (!Number.isInteger(jumlahPc) || jumlahPc < 1) {
          return res.status(400).json({ ok: false, error: 'Jumlah PC harus bilangan bulat positif.' });
        }
        if (jumlahPc > 44) {
          return res.status(400).json({ ok: false, error: 'Jumlah PC melebihi kapasitas lab.' });
        }
        b.mode = 'representative';
        b.jumlahPc = jumlahPc;
        delete b.pcIds; // tolak pcIds dari browser
        delete b.pcId;
      } else {
        if (!PC_RE.test(String(b.pcId || ''))) {
          return res.status(400).json({ ok: false, error: 'Pilihan PC tidak valid.' });
        }
        b.mode = 'individual';
        b.jumlahPc = 1;
      }

      b.nama = String(b.nama).trim();
      b.kelas = String(b.kelas).trim();
      b.tujuan = String(b.tujuan).trim();
    }

    if (type === 'end') {
      if (!SID_RE.test(String(b.sessionId || ''))) {
        return res.status(400).json({ ok: false, error: 'ID sesi tidak valid.' });
      }
      const mode = String(b.mode || 'individual');
      if (mode !== 'individual' && mode !== 'representative') {
        return res.status(400).json({ ok: false, error: 'Mode sesi tidak valid.' });
      }
      if (mode !== 'representative' && !PC_RE.test(String(b.pcId || ''))) {
        return res.status(400).json({ ok: false, error: 'PC sesi tidak valid.' });
      }
      b.mode = mode;
    }

    if (type === 'pc_heartbeat') {
      if (!SID_RE.test(String(b.sessionId || '')) || !PC_RE.test(String(b.pcId || ''))) {
        return res.status(400).json({ ok: false, error: 'Data sesi tidak valid.' });
      }
    }

    const data = await gasPost(b);
    res.status(200).json(data);
  } catch (e) {
    res.status(502).json({ ok: false, error: e.message || 'Permintaan gagal diproses.' });
  }
};
'use strict';
const { gas } = require('../_lib/gas');
const { method, sendGasError } = require('../_lib/http');

// Status PC bersifat publik & non-sensitif. Di-cache sebentar di CDN Vercel supaya puluhan
// siswa yang membuka form bersamaan tidak membebani Apps Script.
module.exports = async (req, res) => {
  if (!method(req, res, ['GET'], 'public, s-maxage=3, stale-while-revalidate=20')) return;
  try {
    const data = await gas({ type: 'pcStatus' }, { timeoutMs: 9000, retries: 1 });
    if (!data || data.ok === false) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({ ok: false, error: (data && data.error) || 'Status PC tidak dapat dimuat.' });
    }
    return res.status(200).json(data);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return sendGasError(res, e);
  }
};

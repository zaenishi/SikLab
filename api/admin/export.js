const XLSX = require('xlsx');
const { gasGet } = require('../_lib/gas');
const { requireAdmin } = require('../_lib/security');
const { method } = require('../_lib/http');

module.exports = async (req, res) => {
  if (!method(req, res, ['GET'])) return;
  if (!requireAdmin(req, res)) return;
  try {
    const format = String((req.query && req.query.format) || 'json').toLowerCase();
    const data = await gasGet('export');

    if (format === 'xlsx') {
      const headers = Array.isArray(data.headers) ? data.headers : [];
      const rows = Array.isArray(data.rows) ? data.rows : [];
      const aoa = [headers, ...rows];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      // Lebar kolom proporsional
      const widths = headers.map((h, i) => {
        const name = String(h || '').toLowerCase();
        if (name.indexOf('tanggal') !== -1 || name.indexOf('mulai') !== -1 || name.indexOf('selesai') !== -1) return { wch: 22 };
        if (name.indexOf('nama') !== -1 || name.indexOf('tujuan') !== -1) return { wch: 26 };
        if (name.indexOf('pcids') !== -1 || name.indexOf('groupsession') !== -1) return { wch: 30 };
        return { wch: 16 };
      });
      ws['!cols'] = widths;
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Kunjungan');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      const filename = 'log-lab-' + new Date().toISOString().slice(0, 10) + '.xlsx';
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      return res.status(200).send(buffer);
    }

    return res.status(200).json({ ok: true, headers: data.headers || [], rows: data.rows || [] });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'Export gagal dimuat.' });
  }
};
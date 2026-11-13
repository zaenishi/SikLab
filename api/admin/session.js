const { requireAdmin, SESSION_TTL } = require('../_lib/security');
const { method } = require('../_lib/http');

module.exports = async (req, res) => {
  if (!method(req, res, ['GET'])) return;
  if (!requireAdmin(req, res)) return;
  res.status(200).json({ ok: true, role: 'admin', ttl: SESSION_TTL });
};
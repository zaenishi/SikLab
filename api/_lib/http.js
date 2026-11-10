const { securityHeaders } = require('./security');
function method(req, res, allowed) { securityHeaders(res); if (!allowed.includes(req.method)) { res.setHeader('Allow', allowed.join(', ')); res.status(405).json({ok:false,error:'Method tidak diizinkan.'}); return false; } return true; }
function jsonBody(req) { if (typeof req.body === 'object' && req.body) return req.body; try { return JSON.parse(req.body || '{}'); } catch { return {}; } }
module.exports = { method, jsonBody };

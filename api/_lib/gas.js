const { required } = require('./security');
async function gasPost(payload) {
  const url = required('GAS_API_URL');
  const secret = required('GAS_GATEWAY_SECRET');
  const response = await fetch(url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ ...payload, gatewayKey:secret }) });
  const text = await response.text();
  let data; try { data = JSON.parse(text); } catch { throw new Error('Google Apps Script mengembalikan respons tidak valid.'); }
  if (!response.ok || !data.ok) throw new Error(data.error || `Google Apps Script HTTP ${response.status}`);
  return data;
}
async function gasGet(action, extra = {}) {
  const url = new URL(required('GAS_API_URL'));
  url.searchParams.set('action', action); url.searchParams.set('key', required('GAS_GATEWAY_SECRET'));
  Object.entries(extra).forEach(([k,v]) => url.searchParams.set(k, String(v)));
  const response = await fetch(url, { cache:'no-store' });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || `Google Apps Script HTTP ${response.status}`);
  return data;
}
module.exports = { gasPost, gasGet };

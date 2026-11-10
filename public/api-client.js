async function apiRequest(url, options = {}) {
  const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin', ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({ ok: false, error: 'Respons server tidak valid.' }));
  if (!response.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${response.status}`);
  return { ok: true, status: response.status, json: async () => data, data };
}
function apiGet(action) { const route = action === 'pcStatus' ? 'pc-status' : action; return apiRequest(`/api/public/${route}`); }
function apiPost(payload) { return apiRequest('/api/visit', { method: 'POST', body: JSON.stringify(payload) }); }
async function adminApi(url, options = {}) {
  const response = await apiRequest(url, { ...options, method: options.method || 'GET' });
  return response;
}

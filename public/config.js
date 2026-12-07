window.SIKLAB_CONFIG = Object.freeze({
  appName: 'SikLab',
  version: '3.0.0',
  pcCount: 44,
  cooldownMs: 60000,       // jeda antar pengiriman dari perangkat yang sama
  heartbeatMs: 120000,     // sinyal "PC masih dipakai" (cukup jarang, hemat kuota Apps Script)
  pcPollMs: 20000          // penyegaran daftar PC saat form terbuka
});

const FONTE_API_KEY = process.env.FONTE_API_KEY;
const FONTE_URL = 'https://api.fonnte.com/send';

const norm = n => {
  if (!n) return null;
  let p = String(n).replace(/[\s\-\+\(\)]/g, '');
  if (p.startsWith('0')) p = '62' + p.slice(1);
  if (!p.startsWith('62')) p = '62' + p;
  return p.length >= 10 ? p : null;
};

const sendWA = async (target, message) => {
  const phone = norm(target);
  // DEBUG: log SEMUA langkah
  console.log(`[FONTE] KEY loaded: ${FONTE_API_KEY ? 'YA (' + FONTE_API_KEY.substring(0, 4) + '...)' : 'TIDAK ADA'}`);
  console.log(`[FONTE] raw target: "${target}" → normalized: ${phone}`);
  if (!phone || !FONTE_API_KEY) {
    console.log('[FONTE] Skip — phone atau key kosong');
    return;
  }
  try {
    console.log(`[FONTE] mengirim ke ${phone}...`);
    const res = await fetch(FONTE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': FONTE_API_KEY },
      body: JSON.stringify({ target: phone, message }),
    });
    const data = await res.json();
    console.log(`[FONTE] ✅ response:`, data);
  } catch (e) { console.error('[FONTE] ❌ error:', e.message); }
};

module.exports = { sendWA };
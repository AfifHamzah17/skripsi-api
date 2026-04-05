const cron = require('node-cron');
const db = require('../utils/firestore');
const { createNotif } = require('../services/notifikasi-service');
const { sendWA } = require('../services/fonnte-service');
const getDoc = async (c, id) => { if (!id) return null; const s = await db.collection(c).doc(id).get(); return s.exists ? { id: s.id, ...s.data() } : null; };
const alatStr = a => a ? (a.merek ? `${a.nama} ${a.merek}` : a.nama) : 'Alat';
const elapsedFmt = ms => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60), r = m % 60; return h === 0 ? `${r} menit` : r === 0 ? `${h} jam` : `${h} jam ${r} menit`; };

const startReminderCron = () => {
  console.log('[CRON] ⏰ Reminder registered');

  // Cleanup notifikasi expired tiap jam 3 pagi
  cron.schedule('0 3 * * *', async () => {
    try {
      console.log('[CRON] 🗑️ Cleaning expired notifikasi');
      const now = new Date().toISOString();
      const snap = await db.collection('notifikasi').where('expiresAt', '<=', now).limit(500).get();
      if (snap.empty) { console.log('[CRON] 🗑️ No expired'); return; }
      let batch = db.batch(), count = 0;
      for (const doc of snap.docs) { batch.delete(doc.ref); count++; if (count % 500 === 0) { await batch.commit(); batch = db.batch(); } }
      if (count % 500 !== 0) await batch.commit();
      console.log(`[CRON] 🗑️ Deleted ${count} expired`);
    } catch (e) { console.error('[CRON] 🗑️ cleanup error:', e.message); }
  }, { timezone: 'Asia/Jakarta' });

  // Reminder peminjaman tiap jam
  cron.schedule('0 * * * *', async () => {
    const now = new Date();
    const wib = parseInt(now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }));
    console.log(`[CRON] 🔄 WIB ${wib}:00`);
    const snap = await db.collection('peminjaman').where('status', '==', 'disetujui').get();
    if (snap.empty) return;
    for (const doc of snap.docs) {
      const d = doc.data(), rem = d.reminders || {}, pid = doc.id;
      const pt = d.tanggalPeminjaman?.toDate?.() ? d.tanggalPeminjaman.toDate() : new Date(d.tanggalPeminjaman);
      const elMs = now - pt, elH = elMs / 3600000, el = elapsedFmt(elMs);
      const [u, a] = await Promise.all([getDoc('users', d.userId), getDoc('alat', d.alatId)]);
      const nm = u?.nama || 'Siswa', as = alatStr(a), hp = u?.nohp;
      if (wib >= 17 && !rem.deadline) {
        await sendWA(hp, `⏰ *BATAS WAKTU HABIS*\n\nHalo ${nm}, peminjaman ${as} Anda telah melewati batas waktu pengembalian (17:00 WIB).\n\nMohon segera kembalikan alat tersebut. Jika tidak, akan ada sanksi sesuai aturan yang berlaku.\n\nTerima kasih.`);
        await createNotif(d.userId, `Batas waktu peminjaman ${as} telah habis. Segera kembalikan.`, 'warning', pid, '#/siswa/riwayat');
        await db.collection('peminjaman').doc(pid).update({ 'reminders.deadline': new Date().toISOString() });
        console.log(`[CRON] 🚨 Deadline → ${nm}`); continue;
      }
      if (wib >= 7 && wib < 17 && elH >= 8 && !rem.warning8) {
        await sendWA(hp, `⚠️ *PERINGATAN*\n\nHalo ${nm}, peminjaman ${as} sudah ${el} berlalu sejak meminjam.\n\nSegera kembalikan alat tersebut. Batas waktu pengembalian maksimal pukul 17:00 WIB.\n\nTerima kasih.`);
        await createNotif(d.userId, `Peminjaman ${as} sudah ${el} berlalu. Segera kembalikan.`, 'warning', pid, '#/siswa/riwayat');
        await db.collection('peminjaman').doc(pid).update({ 'reminders.warning8': new Date().toISOString() });
        console.log(`[CRON] ⚠️ 8h → ${nm}`);
      }
      if (wib >= 7 && wib < 17 && elH >= 6 && !rem.reminder6) {
        await sendWA(hp, `🔔 *PENGINGAT*\n\nHalo ${nm}, peminjaman ${as} sudah ${el} berlalu sejak meminjam.\n\nJangan lupa dikembalikan tepat waktu sesuai aturan yang berlaku ya. Batas waktu pengembalian maksimal pukul 17:00 WIB.\n\nTerima kasih.`);
        await createNotif(d.userId, `Peminjaman ${as} sudah ${el}. Jangan lupa dikembalikan tepat waktu.`, 'info', pid, '#/siswa/riwayat');
        await db.collection('peminjaman').doc(pid).update({ 'reminders.reminder6': new Date().toISOString() });
        console.log(`[CRON] 🔔 6h → ${nm}`);
      }
    }
    console.log(`[CRON] ✅ ${snap.size} checked`);
  }, { timezone: 'Asia/Jakarta' });
};
module.exports = startReminderCron;
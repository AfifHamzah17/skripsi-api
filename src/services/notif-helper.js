const { createNotif } = require('./notifikasi-service');
const { sendWA } = require('./fonnte-service');
const db = require('../utils/firestore');

const getDoc = async (c, id) => { if (!id) return null; const s = await db.collection(c).doc(id).get(); return s.exists ? { id: s.id, ...s.data() } : null; };
const byRole = async r => { try { const s = await db.collection('users').where('role', '==', r).get(); return s.docs.map(d => ({ _did: d.id, ...d.data() })); } catch (e) { console.log(`[NOTIF] byRole(${r}) failed:`, e.message); return []; } };
const alatStr = a => a ? (a.merek ? `${a.nama} ${a.merek}` : a.nama) : 'Alat';

const getGuruWithUser = async (guruId) => {
  if (!guruId) return null;
  const guru = await getDoc('guru', guruId);
  if (guru) { const user = guru.userId ? await getDoc('users', guru.userId) : null; return { userId: user?.id || guruId, nama: user?.nama || guru.nama || 'Guru', nohp: user?.nohp || guru.nohp || null }; }
  const user = await getDoc('users', guruId);
  if (user) return { userId: user.id, nama: user.nama, nohp: user.nohp || null };
  return null;
};

const safeCreate = async (userId, msg, type, relatedId, link) => {
  if (!userId) { console.log(`[NOTIF] ⚠️ skip bell: userId kosong`); return; }
  try { await createNotif(userId, msg, type, relatedId, link); console.log(`[NOTIF] ✅ bell → ${userId}`); }
  catch (e) { console.log(`[NOTIF] ❌ bell gagal → ${userId}: ${e.message}`); }
};

const safeWA = async (nohp, msg, label) => {
  if (!nohp) { console.log(`[NOTIF] ⚠️ skip WA: ${label} nohp kosong`); return; }
  try { console.log(`[FONTE] mengirim WA ke ${nohp}`); await sendWA(nohp, msg); }
  catch (e) { console.log(`[NOTIF] ❌ WA gagal → ${nohp}: ${e.message}`); }
};

const notifyEvent = async (type, d) => {
  try {
    const [u, a, g] = await Promise.all([getDoc('users', d.userId), getDoc('alat', d.alatId), getGuruWithUser(d.guruId)]);
    const nm = u?.nama || 'Siswa', as = alatStr(a), hp = u?.nohp, gn = g?.nama, gh = g?.nohp, gUid = g?.userId;
    console.log(`[NOTIF] ${type} → siswa:${nm}(hp:${hp ? 'ya' : 'tidak'}) guru:${gn || '-'}(hp:${gh ? 'ya' : 'tidak'})`);
    switch (type) {
      case 'request': {
        const petugas = await byRole('petugas');
        console.log(`[NOTIF] petugas:${petugas.length} guruUserId:${gUid || '-'}`);
        for (const p of petugas) {
          await safeCreate(p._did, `${nm} mengajukan peminjaman ${as}`, 'request', d.id, '#/petugas/peminjaman');
          await safeWA(p.nohp, `📋 *PERMOHONAN PEMINJAMAN BARU*\n\nHalo ${p.nama}, siswa ${nm} mengajukan peminjaman ${as}.\n\nSilahkan cek web untuk proses persetujuan.\n\nTerima kasih.`, 'petugas');
        }
        if (d.guruId && g) await safeCreate(gUid, `Siswa ${nm} meminjam ${as} dengan Anda sebagai pendamping`, 'info', d.id, '#/guru/peminjaman');
        else if (d.guruId) console.log(`[NOTIF] ⚠️ guru ${d.guruId} tidak ditemukan`);
        break;
      }
      case 'approve': {
        await safeCreate(d.userId, `Peminjaman ${as} telah disetujui`, 'approve', d.id, '#/siswa/riwayat');
        await safeWA(hp, `✅ *PEMINJAMAN DISETUJUI*\n\nHalo ${nm}, peminjaman ${as} Anda telah disetujui.\n\nSilahkan ambil alat tersebut. Jangan lupa kembalikan sebelum pukul 17:00 WIB ya.\n\nTerima kasih.`, 'siswa');
        break;
      }
      case 'reject': {
        await safeCreate(d.userId, `Peminjaman ${as} ditolak`, 'reject', d.id, '#/siswa/riwayat');
        await safeWA(hp, `❌ *PEMINJAMAN DITOLAK*\n\nHalo ${nm}, peminjaman ${as} Anda ditolak.\n\nSilahkan hubungi petugas untuk informasi lebih lanjut.\n\nTerima kasih.`, 'siswa');
        break;
      }
      case 'return': {
        await safeCreate(d.userId, `Pengembalian ${as} berhasil dicatat. Kondisi baik.`, 'return', d.id, '#/siswa/riwayat');
        break;
      }
      case 'return_damage': {
        if (d.guruId && g) {
          await safeCreate(gUid, `${as} dikembalikan oleh ${nm} dalam kondisi rusak/kurang`, 'warning', d.id, '#/guru/peminjaman');
          await safeWA(gh, `⚠️ *PENGEMBALIAN BERMASALAH*\n\nHalo ${gn}, alat ${as} dikembalikan oleh ${nm} dalam kondisi rusak/kurang.\n\nMohon perhatian dan tindak lanjut Anda.\n\nTerima kasih.`, 'guru');
        } else console.log(`[NOTIF] ⚠️ guru ${d.guruId} tidak ditemukan untuk notif rusak`);
        break;
      }
      case 'cancel': {
        const petugas = await byRole('petugas');
        console.log(`[NOTIF] cancel → petugas:${petugas.length}`);
        for (const p of petugas) await safeCreate(p._did, `${nm} membatalkan peminjaman ${as}`, 'cancel', d.id, '#/petugas/peminjaman');
        break;
      }
    }
  } catch (e) { console.error('[NOTIF] ERROR:', e.message); }
};
module.exports = { notifyEvent };
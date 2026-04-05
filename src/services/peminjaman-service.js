// src/services/peminjaman-service.js
const { getAllDocuments, queryDocuments, getDocumentById, createDocument, updateDocument } = require("../utils/firestore");
const { notifyEvent } = require('./notif-helper');
const Guru = require("../models/guru");

class PeminjamanService {
  constructor() {
    this.col = "peminjaman";
    this.userCol = "users";
    this.alatCol = "alat";
    this.guruCol = "guru";
  }

  // ── AKSI: Buat peminjaman baru ──
  async create(data) {
    const ref = await createDocument(this.col, { ...data, status: 'pending', createdAt: new Date().toISOString() });
    notifyEvent('request', { userId: data.userId, guruId: data.guruId, alatId: data.alatId, id: ref.id }).catch(() => {});
    return ref;
  }

  // ── AKSI: Setujui ──
  async approve(id) {
    await updateDocument(this.col, id, { status: 'disetujui', tanggalPersetujuan: new Date().toISOString() });
    const d = await getDocumentById(this.col, id);
    notifyEvent('approve', { userId: d.userId, guruId: d.guruId, alatId: d.alatId, id }).catch(() => {});
  }

  // ── AKSI: Tolak ──
  async reject(id) {
    await updateDocument(this.col, id, { status: 'ditolak' });
    const d = await getDocumentById(this.col, id);
    notifyEvent('reject', { userId: d.userId, guruId: d.guruId, alatId: d.alatId, id }).catch(() => {});
  }

  // ── AKSI: Pengembalian ──
  async returnAlat(id, kondisi, buktiGambar) {
    const upd = { status: 'kembali', kondisiPengembalian: kondisi, tanggalPengembalian: new Date().toISOString() };
    if (buktiGambar) upd.buktiGambar = buktiGambar;
    await updateDocument(this.col, id, upd);
    const d = await getDocumentById(this.col, id);
    notifyEvent(kondisi === 'baik' ? 'return' : 'return_damage', { userId: d.userId, guruId: d.guruId, alatId: d.alatId, id }).catch(() => {});
  }

  // ── AKSI: Batalkan ──
  async cancel(id) {
    await updateDocument(this.col, id, { status: 'dibatalkan' });
    const d = await getDocumentById(this.col, id);
    notifyEvent('cancel', { userId: d.userId, guruId: d.guruId, alatId: d.alatId, id }).catch(() => {});
  }

  // ── AKSI: Update/edit data ──
  async update(id, data) {
    await updateDocument(this.col, id, data);
    const d = await getDocumentById(this.col, id);
    if (d) notifyEvent('update', { userId: d.userId, guruId: d.guruId, alatId: d.alatId, id }).catch(() => {});
  }

  // ── AKSI: Delete ──
  async delete(id) { const db = require('../utils/firestore').default; await db.collection(this.col).doc(id).delete(); }

  // ── GET: Statistics ──
  async getPeminjamanStatistics() {
    const [pl, ul, al, gl] = await Promise.all([getAllDocuments(this.col), getAllDocuments(this.userCol), getAllDocuments(this.alatCol), getAllDocuments(this.guruCol)]);
    const st = {}, ks = {}, aS = {}, gS = {};
    pl.forEach(p => { st[p.status] = (st[p.status] || 0) + 1; });
    const uk = {}; ul.forEach(u => { if (u.kelas) uk[u.id] = u.kelas; });
    pl.forEach(p => { const k = uk[p.userId]; if (k) ks[k] = (ks[k] || 0) + 1; });
    pl.forEach(p => { if (p.alatId) aS[p.alatId] = (aS[p.alatId] || 0) + 1; });
    pl.forEach(p => { if (p.guruId) gS[p.guruId] = (gS[p.guruId] || 0) + 1; });
    const aD = {}, gD = {};
    Object.keys(aS).forEach(id => { const a = al.find(x => x.id === id); if (a) aD[id] = { nama: a.nama, jumlah: aS[id] }; });
    Object.keys(gS).forEach(id => { const g = gl.find(x => x.id === id); if (g) gD[id] = { nama: g.nama, jumlah: gS[id] }; });
    return { status: st, kelas: ks, alat: aD, guru: gD, totalPeminjaman: pl.length };
  }

  // ── GET: By Status ──
  async getByStatus(status) {
    const list = await queryDocuments(this.col, [{ field: 'status', operator: '==', value: status }]);
    return this._enrich(list);
  }

  // ── GET: By Date Range ──
  async getByDateRange(start, end) {
    const s = new Date(start), e = new Date(end);
    if (isNaN(s) || isNaN(e) || s > e) throw new Error('Invalid date range');
    const list = await queryDocuments(this.col, [{ field: 'tanggalPeminjaman', operator: '>=', value: s.toISOString() }, { field: 'tanggalPeminjaman', operator: '<=', value: e.toISOString() }]);
    return this._enrich(list);
  }

  // ── GET: All with details ──
  async getAllWithDetails() { return this._enrich(await getAllDocuments(this.col)); }

  // ── GET: Riwayat by alat ──
  async getRiwayatByAlat(alatId) {
    const list = await queryDocuments(this.col, [{ field: 'alatId', operator: '==', value: alatId }]);
    const sorted = list.sort((a, b) => new Date(b.tanggalPeminjaman) - new Date(a.tanggalPeminjaman)).slice(0, 5);
    return Promise.all(sorted.map(async p => {
      const u = await getDocumentById(this.userCol, p.userId);
      return { ...p, user: u ? { id: u.id, nama: u.nama, kelas: u.kelas } : null };
    }));
  }

  // ── GET: Count by guru ──
  async countByGuru(guruId, startDate) {
    if (!guruId || !startDate) throw new Error('guruId and startDate required');
    const s = new Date(startDate);
    if (isNaN(s)) throw new Error('Invalid startDate');
    return (await queryDocuments(this.col, [{ field: 'guruId', operator: '==', value: guruId }, { field: 'tanggalPeminjaman', operator: '>=', value: s.toISOString() }])).length;
  }

  // ── GET: Count by kelas ──
  async countByKelas() {
    const [pl, ul] = await Promise.all([getAllDocuments(this.col), getAllDocuments(this.userCol)]);
    const m = {}; ul.forEach(u => { if (u.kelas) m[u.id] = u.kelas; });
    const r = {}; pl.forEach(p => { const k = m[p.userId]; if (k) r[k] = (r[k] || 0) + 1; });
    return r;
  }

  // ── GET: Count pemakaian alat ──
  async countPemakaianAlat() {
    const pl = await getAllDocuments(this.col);
    const r = {}; pl.forEach(p => { if (p.alatId) r[p.alatId] = (r[p.alatId] || 0) + 1; });
    return r;
  }

  // ── Internal: Enrich dengan user, alat, guru ──
  async _enrich(list) {
    const [ul, al, gl] = await Promise.all([getAllDocuments(this.userCol), getAllDocuments(this.alatCol), getAllDocuments(this.guruCol)]);
    const uM = {}, aM = {}, gM = {};
    ul.forEach(u => uM[u.id] = u); al.forEach(a => aM[a.id] = a); gl.forEach(g => gM[g.id] = g);
    return Promise.all(list.map(async p => {
      let guru = gM[p.guruId];
      if (!guru && p.guruId) { try { guru = await new Guru().findById(p.guruId); } catch (e) {} }
      return {
        ...p,
        user: uM[p.userId] ? { id: uM[p.userId].id, nama: uM[p.userId].nama, email: uM[p.userId].email, kelas: uM[p.userId].kelas, nohp: uM[p.userId].nohp } : null,
        alat: aM[p.alatId] ? { id: aM[p.alatId].id, nama: aM[p.alatId].nama, merek: aM[p.alatId].merek } : null,
        guru: guru ? { id: guru.id, nama: guru.nama, email: guru.email, nip: guru.nip, nohp: guru.nohp, mapel: guru.mapel } : null,
      };
    }));
  }
}

module.exports = PeminjamanService;
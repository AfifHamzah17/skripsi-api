// src/controllers/peminjamanController.js
const Peminjaman = require("../models/peminjaman");
const Alat = require("../models/alat");
const Guru = require("../models/guru");
const User = require("../models/user");
const PeminjamanService = require("../services/peminjaman-service");
const responseHandler = require("../utils/response-handler");
const { notifyEvent } = require('../services/notif-helper');

const peminjamanModel = new Peminjaman();
const alatModel = new Alat();
const guruModel = new Guru();
const userModel = new User();

class PeminjamanController {
  static async createPeminjaman(req, res) {
    try {
      const { alatId, jumlah, mapel, guruId } = req.body;
      const userId = req.user.id;
      if (!alatId || !jumlah || !mapel || !guruId) return responseHandler.error(res, 400, "Field alatId, jumlah, mapel, dan guruId wajib diisi");
      const alat = await alatModel.findById(alatId);
      if (!alat) return responseHandler.error(res, 404, `Alat dengan ID ${alatId} tidak ditemukan`);
      if (alat.stok < jumlah) return responseHandler.error(res, 400, "Stok alat tidak cukup");
      let guru = null;
      try { guru = await guruModel.findById(guruId); } catch (e) {}
      if (!guru) { const userGuru = await userModel.findById(guruId); if (userGuru) guru = userGuru; }
      if (!guru) return responseHandler.error(res, 404, "Guru yang dipilih tidak ditemukan");
      const pinjam = await peminjamanModel.create({ userId, alatId, jumlah, mapel, guruId, tanggalPeminjaman: new Date().toISOString(), status: "pending" });

      // ✅ Notif ke petugas + guru
      notifyEvent('request', { userId, guruId, alatId, id: pinjam.id }).catch(() => {});

      return responseHandler.success(res, 201, { message: "Peminjaman berhasil diajukan", result: pinjam });
    } catch (error) { console.error("Error creating peminjaman:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getAllPeminjaman(req, res) {
    try {
      const pinjamList = await peminjamanModel.findAll();
      const peminjamanWithDetails = await Promise.all(pinjamList.map(async (peminjaman) => {
        let user = null, alat = null, guru = null;
        try { user = await userModel.findById(peminjaman.userId); } catch (e) {}
        try { alat = await alatModel.findById(peminjaman.alatId); } catch (e) {}
        try {
          const guruDoc = await guruModel.findById(peminjaman.guruId);
          if (guruDoc) { const guruUser = await userModel.findById(guruDoc.userId); guru = { id: guruDoc.id, nama: guruUser ? guruUser.nama : "Tidak diketahui", nip: guruUser ? (guruUser.nip || "-") : "-", email: guruUser ? guruUser.email : "-", nohp: guruUser ? (guruUser.nohp || "-") : "-", mapel: guruDoc.mapel || [] }; }
        } catch (error) {
          try { const fb = await userModel.findById(peminjaman.guruId); if (fb) guru = { id: fb.id, nama: fb.nama, nip: fb.nip || "-", email: fb.email, nohp: fb.nohp || "-", mapel: fb.mapel || [] }; } catch (e) {}
        }
        return { ...peminjaman, user: user ? { id: user.id, nama: user.nama, email: user.email, kelas: user.kelas, nohp: user.nohp || "-", nisn: user.nisn || "-", role: user.role, foto: user.foto || null } : null, alat: alat ? { id: alat.id, nama: alat.nama, kondisi: alat.kondisi, merek: alat.merek } : null, guru };
      }));
      return responseHandler.success(res, 200, { result: peminjamanWithDetails });
    } catch (error) { console.error("Error getting all peminjaman:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getMyPeminjaman(req, res) {
    try {
      const pinjamList = await peminjamanModel.findByUserId(req.user.id) || [];
      const peminjamanWithDetails = await Promise.all(pinjamList.map(async (peminjaman) => { const alat = await alatModel.findById(peminjaman.alatId); return { ...peminjaman, alat: alat ? { id: alat.id, nama: alat.nama, kondisi: alat.kondisi } : null }; }));
      return responseHandler.success(res, 200, { result: peminjamanWithDetails });
    } catch (error) { console.error("Error getting my peminjaman:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getPeminjamanByGuru(req, res) {
    try {
      const guruData = await guruModel.findByUserId(req.user.id);
      if (!guruData) return responseHandler.success(res, 200, { result: [] });
      const allPeminjaman = await peminjamanModel.findAll();
      const filtered = allPeminjaman.filter(p => p.guruId === guruData.id);
      const result = await Promise.all(filtered.map(async (p) => {
        let user = null, alat = null;
        if (p.userId) try { user = await userModel.findById(p.userId); } catch (e) {}
        if (p.alatId) try { alat = await alatModel.findById(p.alatId); } catch (e) {}
        return { ...p, user: user ? { nama: user.nama, kelas: user.kelas || '-' } : { nama: '-', kelas: '-' }, alat: alat ? { nama: alat.nama } : { nama: '-' } };
      }));
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      return res.status(200).json({ success: true, result });
    } catch (error) { console.error("Error getting peminjaman by guru:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  // ✅ APPROVE / REJECT — notif + WA ke siswa
  static async updateStatusPeminjaman(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!["disetujui", "ditolak"].includes(status)) return responseHandler.error(res, 400, "Status harus 'disetujui' atau 'ditolak'");
      const pinjam = await peminjamanModel.findById(id);
      if (!pinjam) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      if (pinjam.status !== "pending") return responseHandler.error(res, 400, "Hanya peminjaman dengan status pending yang dapat diubah");
      await peminjamanModel.updateStatus(id, status);
      if (status === "disetujui") await alatModel.updateStok(pinjam.alatId, -pinjam.jumlah);

      // ✅ Notif + WA ke siswa
      notifyEvent(status === 'disetujui' ? 'approve' : 'reject', {
        userId: pinjam.userId, guruId: pinjam.guruId, alatId: pinjam.alatId, id,
      }).catch(() => {});

      return responseHandler.success(res, 200, { message: `Peminjaman berhasil ${status === "disetujui" ? "disetujui" : "ditolak"}` });
    } catch (error) { console.error("Error updating peminjaman status:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async returnAlat(req, res) {
    try {
      const pinjamId = req.params.id;
      const pinjam = await peminjamanModel.findById(pinjamId);
      if (!pinjam) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      if (pinjam.status === "kembali") return responseHandler.error(res, 400, "Alat sudah dikembalikan");
      if (pinjam.status !== "disetujui") return responseHandler.error(res, 400, "Hanya peminjaman yang disetujui yang dapat dikembalikan");
      await peminjamanModel.updateStatus(pinjamId, "kembali", new Date().toISOString());
      await alatModel.updateStok(pinjam.alatId, pinjam.jumlah);

      // ✅ Notif ke siswa
      notifyEvent('return', { userId: pinjam.userId, guruId: pinjam.guruId, alatId: pinjam.alatId, id: pinjamId }).catch(() => {});

      return responseHandler.success(res, 200, { message: "Pengembalian alat berhasil diproses" });
    } catch (error) { console.error("Error returning alat:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  // ✅ RETURN WITH CONDITION — notif ke siswa + notif WA ke guru kalau rusak
  static async returnAlatWithCondition(req, res) {
    try {
      const pinjamId = req.params.id;
      const { condition, buktiGambar } = req.body;
      if (!condition) return responseHandler.error(res, 400, "Kondisi pengembalian harus diisi");
      const pinjam = await peminjamanModel.findById(pinjamId);
      if (!pinjam) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      if (pinjam.status === "kembali") return responseHandler.error(res, 400, "Alat sudah dikembalikan");
      if (pinjam.status !== "disetujui") return responseHandler.error(res, 400, "Hanya peminjaman yang disetujui yang dapat dikembalikan");
      let buktiUrl = null;
      if ((condition === "kurang" || condition === "rusak berat") && buktiGambar) {
        try {
          const { uploadToBucket, deleteFromBucket } = require("../utils/scriptBucket");
          if (pinjam.buktiGambar) await deleteFromBucket(pinjam.buktiGambar);
          const base64Data = buktiGambar.replace(/^data:image\/\w+;base64,/, "");
          const buffer = Buffer.from(base64Data, "base64");
          const tag = condition === "rusak berat" ? "rusak" : "kurang";
          const filename = `bukti_${pinjamId}_${Date.now()}_${tag}.jpg`;
          buktiUrl = await uploadToBucket({ buffer, filename, mimetype: "image/jpeg", subfolder: "peminjaman" });
        } catch (uploadErr) { return responseHandler.error(res, 500, "Gagal mengupload bukti gambar"); }
      }
      const tanggalKembali = new Date().toISOString();
      const extraData = {};
      if (buktiUrl) extraData.buktiGambar = buktiUrl;
      await peminjamanModel.returnPeminjamanWithCondition(pinjamId, condition, tanggalKembali, extraData);
      await alatModel.updateStok(pinjam.alatId, pinjam.jumlah);

      // ✅ Notif: baik → siswa, rusak → siswa + guru (WA)
      notifyEvent(condition === 'baik' ? 'return' : 'return_damage', {
        userId: pinjam.userId, guruId: pinjam.guruId, alatId: pinjam.alatId, id: pinjamId,
      }).catch(() => {});

      return responseHandler.success(res, 200, { message: "Pengembalian alat berhasil diproses" });
    } catch (error) {
      console.error("[RETURN] FATAL:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async getLaporanGuru(req, res) {
    try {
      const userId = req.user.id;
      const role = req.user.role;
      let filteredPeminjaman = [];
      if (role === 'guru') { const guruData = await guruModel.findByUserId(userId); if (guruData) { const all = await peminjamanModel.findAll(); filteredPeminjaman = all.filter(p => p.guruId === guruData.id); } }
      else if (role === 'petugas') filteredPeminjaman = await peminjamanModel.findAll();
      const result = await Promise.all(filteredPeminjaman.map(async (p) => { let user = null, alat = null; try { user = await userModel.findById(p.userId); } catch(e) {} try { alat = await alatModel.findById(p.alatId); } catch(e) {} return { ...p, user: user ? { nama: user.nama, kelas: user.kelas } : { nama: 'Unknown', kelas: '-' }, alat: alat ? { nama: alat.nama } : { nama: 'Unknown' } }; }));
      return responseHandler.success(res, 200, { result });
    } catch (error) { console.error("Error getting laporan guru:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getLaporanKelas(req, res) {
    try { const peminjamanService = new PeminjamanService(); return responseHandler.success(res, 200, { result: await peminjamanService.countPeminjamanByKelas() }); }
    catch (error) { console.error("Error getting laporan kelas:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getLaporanAlat(req, res) {
    try {
      const peminjamanService = new PeminjamanService();
      const alatMap = await peminjamanService.countPemakaianAlat();
      const alatDetails = {};
      for (const [alatId, count] of Object.entries(alatMap)) { const alat = await alatModel.findById(alatId); if (alat) alatDetails[alatId] = { nama: alat.nama, jumlah: count }; }
      return responseHandler.success(res, 200, { result: alatDetails });
    } catch (error) { console.error("Error getting laporan alat:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getPeminjamanById(req, res) {
    try {
      const { id } = req.params;
      const peminjaman = await peminjamanModel.findById(id);
      if (!peminjaman) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      let isAllowed = false;
      if (req.user.role === "siswa") isAllowed = peminjaman.userId === req.user.id;
      else if (req.user.role === "guru") { try { const guruData = await guruModel.findByUserId(req.user.id); isAllowed = guruData && peminjaman.guruId === guruData.id; } catch (error) { isAllowed = false; } }
      else if (req.user.role === "petugas" || req.user.role === "admin") isAllowed = true;
      if (!isAllowed) return responseHandler.error(res, 403, "Akses ditolak");
      const alat = await alatModel.findById(peminjaman.alatId);
      let guru = null;
      try {
        const guruDoc = await guruModel.findById(peminjaman.guruId);
        if (guruDoc) { const guruUser = await userModel.findById(guruDoc.userId); guru = { id: guruDoc.id, nama: guruUser ? guruUser.nama : 'Tidak diketahui', nip: guruUser ? (guruUser.nip || '-') : '-', email: guruUser ? guruUser.email : '-', mapel: guruDoc.mapel || [] }; }
      } catch (error) { try { const fb = await userModel.findById(peminjaman.guruId); if (fb) guru = { id: fb.id, nama: fb.nama, nip: fb.nip || '-', email: fb.email, mapel: fb.mapel || [] }; } catch (e) {} }
      return responseHandler.success(res, 200, { message: "Berhasil mengambil detail peminjaman", result: { ...peminjaman, alat: alat ? { id: alat.id, nama: alat.nama, kondisi: alat.kondisi } : null, guru } });
    } catch (error) { console.error("Error getting peminjaman by ID:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  // ✅ CANCEL — notif ke petugas
  static async cancelPeminjaman(req, res) {
    try {
      const { id } = req.params;
      const peminjaman = await peminjamanModel.findById(id);
      if (!peminjaman) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      if (peminjaman.status !== "pending") return responseHandler.error(res, 400, "Hanya peminjaman dengan status pending yang dapat dibatalkan");
      if (req.user.role === "siswa" && peminjaman.userId !== req.user.id) return responseHandler.error(res, 403, "Akses ditolak");
      await peminjamanModel.updateStatus(id, "dibatalkan");

      // ✅ Notif ke semua petugas (baik siswa atau petugas yang batalkan)
      notifyEvent('cancel', {
        userId: peminjaman.userId, guruId: peminjaman.guruId, alatId: peminjaman.alatId, id,
      }).catch(() => {});

      return responseHandler.success(res, 200, { message: "Peminjaman berhasil dibatalkan" });
    } catch (error) { console.error("Error cancelling peminjaman:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async editPeminjaman(req, res) {
    try {
      const { id } = req.params;
      const { jumlah, mapel, kondisiPengembalian } = req.body;
      const peminjaman = await peminjamanModel.findById(id);
      if (!peminjaman) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      if (req.user.role === "siswa" && peminjaman.userId !== req.user.id) return responseHandler.error(res, 403, "Akses ditolak");
      if (jumlah && (typeof jumlah !== "number" || jumlah <= 0)) return responseHandler.error(res, 400, "Jumlah harus berupa angka positif");
      const updateData = {};
      if (jumlah) updateData.jumlah = jumlah;
      if (mapel) { updateData.mapel = mapel; const guru = await userModel.findTeacherBySubject(mapel); if (guru) updateData.guruId = guru.id; }
      if (kondisiPengembalian) updateData.kondisiPengembalian = kondisiPengembalian;
      const updatedPeminjaman = await peminjamanModel.update(id, updateData);
      return responseHandler.success(res, 200, { message: "Peminjaman berhasil diperbarui", result: updatedPeminjaman });
    } catch (error) { console.error("Error editing peminjaman:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async deletePeminjaman(req, res) {
    try {
      const { id } = req.params;
      const peminjaman = await peminjamanModel.findById(id);
      if (!peminjaman) return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      if (req.user.role !== "petugas") return responseHandler.error(res, 403, "Akses ditolak");
      await peminjamanModel.delete(id);
      return responseHandler.success(res, 200, { message: "Peminjaman berhasil dihapus" });
    } catch (error) { console.error("Error deleting peminjaman:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }

  static async getAlatDetail(req, res) {
    try {
      const { id } = req.params;
      const alat = await alatModel.findById(id);
      if (!alat) return responseHandler.error(res, 404, "Alat tidak ditemukan");
      const peminjamanService = new PeminjamanService();
      const riwayatPeminjaman = await peminjamanService.getRiwayatPeminjamanByAlat(id);
      return responseHandler.success(res, 200, { message: "Berhasil mengambil detail alat", result: { ...alat, riwayatPeminjaman } });
    } catch (error) { console.error("Error getting alat detail:", error); return responseHandler.error(res, 500, error.message || "Internal server error"); }
  }
}

module.exports = PeminjamanController;
// src/routes/dashboard.js
const express = require("express");
const { verifyToken } = require("../middlewares/auth");
const db = require("../utils/firestore");

// FIX 1: Add the missing import for UserService
const UserService = require("../services/user-service");
const PeminjamanService = require("../services/peminjaman-service");
const AlatService = require("../services/alat-service");

const router = express.Router();

// FIX 2: Instantiate all services with the 'db' object
const userService = new UserService(db);
const peminjamanService = new PeminjamanService(db); // Pass 'db' here
const alatService = new AlatService(db);

router.get("/stats", verifyToken, async (req, res) => {
  try {
    // Query param: guruId, periode (1,3,6 bulan)
    const { guruId, periode = 1 } = req.query;

    // Validate guru
    const guru = await userService.getGuruById(guruId);
    if (!guru) {
      return res.status(400).json({ error: true, message: "Guru tidak ditemukan" });
    }

    // Hitung tanggal mulai periode
    const now = new Date();
    const startDate = new Date(now.setMonth(now.getMonth() - Number(periode)));
    const startDateStr = startDate.toISOString().split("T")[0];

    // Hitung peminjaman guru dalam periode
    const peminjamanCount = await peminjamanService.countPeminjamanByGuru(guruId, startDateStr);

    // Hitung peminjaman per kelas (top kelas)
    const kelasMap = await peminjamanService.countPeminjamanByKelas();
    const kelasSorted = Object.entries(kelasMap).sort((a, b) => b[1] - a[1]);
    const topKelas = kelasSorted.length ? kelasSorted[0][0] : null;

    // Total pemakaian alat (dipinjam berapa kali)
    const alatUsageMap = await peminjamanService.countPemakaianAlat();

    // Ambil detail alat beserta total pemakaian
    const alatUsageDetail = [];
    for (const [alatId, count] of Object.entries(alatUsageMap)) {
      const alat = await alatService.getAlatById(alatId);
      if (alat) {
        alatUsageDetail.push({ alat, pemakaian: count });
      }
    }

    return res.json({
      error: false,
      message: "Statistik peminjaman berhasil diambil",
      result: {
        guru: { id: guruId, nama: guru.nama, mataPelajaran: guru.mataPelajaran },
        peminjamanDalamPeriode: peminjamanCount,
        kelasTerbanyakMeminjam: topKelas,
        alatDipakai: alatUsageDetail,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

module.exports = router;
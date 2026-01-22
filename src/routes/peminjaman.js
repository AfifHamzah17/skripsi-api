// src/routes/peminjaman.js
const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");
const PeminjamanController = require("../controllers/peminjamanController");
// TAMBAHKAN IMPOR INI
const AlatController = require("../controllers/alatController");

// Buat peminjaman baru (hanya siswa)
router.post("/", verifyToken, checkRole("siswa"), PeminjamanController.createPeminjaman);

// Lihat semua peminjaman (hanya petugas)
router.get("/", verifyToken, checkRole("petugas"), PeminjamanController.getAllPeminjaman);

// Lihat peminjaman user sendiri (siswa)
router.get("/my", verifyToken, checkRole("siswa"), PeminjamanController.getMyPeminjaman);

// Lihat peminjaman berdasarkan guru (guru)
router.get("/guru", verifyToken, checkRole("guru"), PeminjamanController.getPeminjamanByGuru);

// Update status peminjaman (hanya petugas)
router.put("/:id/status", verifyToken, checkRole("petugas"), PeminjamanController.updateStatusPeminjaman);

// Update status pengembalian alat (hanya petugas)
router.put("/:id/return", verifyToken, checkRole("petugas"), PeminjamanController.returnAlat);

// === TAMBAHKAN ROUTE INI ===
// Update status pengembalian alat dengan kondisi (hanya petugas)
router.put("/:id/return-condition", verifyToken, checkRole("petugas"), PeminjamanController.returnAlatWithCondition);

// Endpoint untuk laporan (hanya petugas)
router.get("/laporan/guru", verifyToken, checkRole("petugas"), PeminjamanController.getLaporanGuru);

// Endpoint untuk laporan per kelas (hanya petugas)
router.get("/laporan/kelas", verifyToken, checkRole("petugas"), PeminjamanController.getLaporanKelas);

// Endpoint untuk laporan pemakaian alat (hanya petugas)
router.get("/laporan/alat", verifyToken, checkRole("petugas"), PeminjamanController.getLaporanAlat);

// Endpoint untuk mendapatkan detail peminjaman berdasarkan ID
router.get("/:id", verifyToken, PeminjamanController.getPeminjamanById);

// Endpoint untuk membatalkan peminjaman (siswa dan petugas)
router.put("/:id/cancel", verifyToken, PeminjamanController.cancelPeminjaman);

// Endpoint untuk mengedit peminjaman (siswa dan petugas)
router.put("/:id", verifyToken, PeminjamanController.editPeminjaman);

// HAPUS BARIS INI KARENA KURANG LOGIS DAN SUDAH ADA ALTERNATIFNYA
// router.get("/:id/detail", verifyToken, checkRole("petugas"), AlatController.getAlatDetail);

router.get("/:id/alat-detail", verifyToken, checkRole("petugas"), PeminjamanController.getAlatDetail);

// Endpoint untuk menghapus peminjaman (hanya petugas)
router.delete("/:id", verifyToken, checkRole("petugas"), PeminjamanController.deletePeminjaman);

module.exports = router;
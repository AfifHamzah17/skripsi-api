// src/routes/alat.js
const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");
const AlatController = require("../controllers/alatController");

// Lihat semua alat (petugas dan siswa)
router.get("/", verifyToken, checkRole(["petugas", "siswa"]), AlatController.getAllAlat);

// Buat alat baru (hanya petugas)
router.post("/", verifyToken, checkRole("petugas"), AlatController.createAlat);

// Lihat detail alat berdasarkan ID (hanya petugas)
router.get("/:id", verifyToken, checkRole("petugas"), AlatController.getAlatById);

// TAMBAHKAN ROUTE INI: Lihat detail alat dengan riwayat peminjaman (hanya petugas)
router.get("/:id/detail", verifyToken, checkRole("petugas"), AlatController.getAlatDetail);

// Update alat (hanya petugas)
router.put("/:id", verifyToken, checkRole("petugas"), AlatController.updateAlat);

// Hapus alat (hanya petugas)
router.delete("/:id", verifyToken, checkRole("petugas"), AlatController.deleteAlat);

module.exports = router;
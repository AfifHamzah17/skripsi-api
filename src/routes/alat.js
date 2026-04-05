// src/routes/alat.js
const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");
const AlatController = require("../controllers/alatController");
const multer = require("multer");

// Configure multer for image upload
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Lihat semua alat (petugas dan siswa)
router.get("/", verifyToken, AlatController.getAllAlat);

// Buat alat baru (hanya petugas)
router.post("/", verifyToken, checkRole("petugas"), upload.single('gambar'), AlatController.createAlat);

// Lihat detail alat berdasarkan ID (hanya petugas)
router.get("/:id", verifyToken, checkRole("petugas"), AlatController.getAlatById);

// Lihat detail alat dengan riwayat peminjaman (hanya petugas)
router.get("/:id/detail", verifyToken, checkRole("petugas"), AlatController.getAlatDetail);

// Update alat (hanya petugas)
router.put("/:id", verifyToken, checkRole("petugas"), upload.single('gambar'), AlatController.updateAlat);

// Hapus alat (hanya petugas)
router.delete("/:id", verifyToken, checkRole("petugas"), AlatController.deleteAlat);

// Get alat statistics
router.get("/statistics", verifyToken, AlatController.getAlatStatistics);

module.exports = router;
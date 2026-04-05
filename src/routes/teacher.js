// src/routes/teacher.js
const express = require("express");
const TeacherController = require("../controllers/teacherController");
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");

const router = express.Router();

// === 1. SPECIFIC ROUTES (Harus di atas route dinamis) ===

// Endpoint untuk guru mengecek mapelnya sendiri (Tanpa parameter)
router.get("/mapel", verifyToken, checkRole("guru"), TeacherController.checkTeacherMapel);
router.post("/mapel", verifyToken, checkRole("guru"), TeacherController.saveTeacherMapel);
router.put('/mapel/:userId', verifyToken, checkRole("admin", "petugas"), TeacherController.updateTeacherMapel);

// Endpoint mencari guru berdasarkan User ID (Parameter :userId)
router.get("/user/:userId", verifyToken, checkRole("admin", "petugas"), TeacherController.getTeacherByUserId);

// Endpoint mencari guru berdasarkan nama Mapel (Parameter :mapel)
router.get("/mapel/:mapel", verifyToken, checkRole("siswa", "guru", "petugas"), TeacherController.getGuruByMapel);

// === 2. GENERAL ROUTES (Dengan parameter ID umum) ===

// Route ini harus PALING BAWAH karena akan menangkap semua string setelah /teachers/
router.get("/:id", verifyToken, checkRole("admin", "petugas"), TeacherController.getTeacherById);
router.post("/", verifyToken, checkRole("admin", "petugas"), TeacherController.createTeacher);
router.put("/:id", verifyToken, checkRole("admin", "petugas"), TeacherController.updateTeacher);
router.delete("/:id", verifyToken, checkRole("admin", "petugas"), TeacherController.deleteTeacher);

// Route ini juga harus di atas /:id jika ingin list semua guru
router.get("/", verifyToken, checkRole("admin", "petugas"), TeacherController.getAllTeachers);

module.exports = router;
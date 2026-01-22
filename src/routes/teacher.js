// src/routes/teacher.js
const express = require("express");
const TeacherController = require("../controllers/teacherController");
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");

const router = express.Router();

// Endpoint untuk mendapatkan guru berdasarkan mapel (untuk siswa)
// PASTIKAN ROUTE INI ADA DI BAGIAN ATAS
router.get("/mapel/:mapel", verifyToken, checkRole(["siswa", "guru", "petugas"]), TeacherController.getGuruByMapel);

// Endpoint untuk guru (hanya guru yang bisa akses)
router.get("/mapel", verifyToken, checkRole(["guru"]), TeacherController.checkTeacherMapel);
router.post("/mapel", verifyToken, checkRole(["guru"]), TeacherController.saveTeacherMapel);

// Hanya admin dan petugas yang boleh akses guru
router.post("/", verifyToken, checkRole(["admin", "petugas"]), TeacherController.createTeacher);
router.get("/", verifyToken, checkRole(["admin", "petugas"]), TeacherController.getAllTeachers);
router.get("/:id", verifyToken, checkRole(["admin", "petugas"]), TeacherController.getTeacherById);
router.put("/:id", verifyToken, checkRole(["admin", "petugas"]), TeacherController.updateTeacher);
router.delete("/:id", verifyToken, checkRole(["admin", "petugas"]), TeacherController.deleteTeacher);
router.get("/user/:userId", verifyToken, checkRole(["admin", "petugas"]), TeacherController.getTeacherByUserId);

module.exports = router;
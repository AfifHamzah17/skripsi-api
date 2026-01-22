// src/routes/user.js

const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/user"); // Import the User model

// --- FIX IS HERE ---
// Import both middleware functions from the single, correct file
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");


const router = express.Router();
const userModel = new User();

// Validator password
const isValidPassword = (password) =>
  /^(?=.*[A-Z])(?=.*[\d\W]).{8,}$/.test(password);

// GET all users (petugas & admin)
router.get("/", verifyToken, checkRole("petugas", "admin"), async (req, res) => {
  try {
    // The model doesn't have a findAll, so we fetch by role. This is a limitation.
    // A better approach would be to add a findAll() method to the User model.
    // For now, let's fetch all roles and combine them.
    const siswa = await userModel.findByRole("siswa");
    const guru = await userModel.findByRole("guru");
    const admin = await userModel.findByRole("admin");
    const petugas = await userModel.findByRole("petugas");
    
    const allUsers = [...siswa, ...guru, ...admin, ...petugas];

    return res.status(200).json({ error: false, users: allUsers });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// GET user by id (petugas & admin)
router.get("/:id", verifyToken, checkRole("petugas", "admin"), async (req, res) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    }
    return res.status(200).json({ error: false, user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// CREATE user (petugas & admin)
router.post("/", verifyToken, checkRole("petugas", "admin"), async (req, res) => {
  try {
    let { nama, email, password, nohp, role, kelas, posisi, nip } = req.body;

    if (!nama || !email || !password || !nohp || !role) {
      return res.status(400).json({
        error: true,
        message: "Field wajib: nama, email, password, nohp, role",
      });
    }

    // Normalisasi
    email = email.toLowerCase();
    nama = nama.toLowerCase();

    const allowedRoles = ["siswa", "guru", "admin", "petugas"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: true, message: "Role tidak valid" });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        error: true,
        message: "Password minimal 8 karakter, dengan huruf besar & angka/simbol",
      });
    }

    // Cek email sudah ada?
    const existingUser = await userModel.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: true, message: "Email sudah terdaftar" });
    }

    const newUserPayload = {
      nama,
      email,
      password, // Model will hash this
      nohp,
      role,
      createdAt: new Date().toISOString(),
    };

    if (role === "siswa") newUserPayload.kelas = kelas;
    if (role === "petugas") newUserPayload.posisi = posisi;
    if (role === "guru" || role === "admin") newUserPayload.nip = nip;

    await userModel.create(newUserPayload);

    return res.status(201).json({ error: false, message: "User berhasil dibuat" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// UPDATE user by id (petugas & admin)
router.put("/:id", verifyToken, checkRole("petugas", "admin"), async (req, res) => {
  try {
    const userId = req.params.id;
    let { nama, email, nohp, role, kelas, posisi, nip } = req.body;

    // Check if user exists first
    const existingUser = await userModel.findById(userId);
    if (!existingUser) {
      return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    }

    // Normalisasi input
    if (email) email = email.toLowerCase();
    if (nama) nama = nama.toLowerCase();

    // Jika email diganti, cek apakah sudah ada email lain yang sama
    if (email && email !== existingUser.email) {
      const emailCheck = await userModel.findByEmail(email);
      if (emailCheck) {
        return res.status(400).json({ error: true, message: "Email sudah terdaftar oleh user lain" });
      }
    }

    // Validasi role harus valid jika diupdate
    if (role) {
      const allowedRoles = ["siswa", "guru", "admin", "petugas"];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ error: true, message: "Role tidak valid" });
      }
    }

    const updatedUserPayload = {};
    if (nama) updatedUserPayload.nama = nama;
    if (email) updatedUserPayload.email = email;
    if (nohp) updatedUserPayload.nohp = nohp;
    if (role) updatedUserPayload.role = role;

    // Sesuaikan fields spesifik role
    if (role === "siswa") {
      updatedUserPayload.kelas = kelas;
    } else {
      updatedUserPayload.kelas = null; // hapus jika role berubah
    }

    if (role === "petugas") {
      updatedUserPayload.posisi = posisi;
    } else {
      updatedUserPayload.posisi = null;
    }

    if (role === "guru" || role === "admin") {
      updatedUserPayload.nip = nip;
    } else {
      updatedUserPayload.nip = null;
    }

    await userModel.update(userId, updatedUserPayload);

    return res.status(200).json({ error: false, message: "User berhasil diperbarui" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// DELETE user by id (petugas & admin)
router.delete("/:id", verifyToken, checkRole("petugas", "admin"), async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await userModel.findById(userId);

    if (!user) {
      return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    }

    await userModel.delete(userId);

    return res.status(200).json({ error: false, message: "User berhasil dihapus" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// RESET password user by id (petugas & admin)
router.post("/:id/reset-password", verifyToken, checkRole("petugas", "admin"), async (req, res) => {
  try {
    const userId = req.params.id;
    const defaultPassword = "Password123!"; // bisa diganti sesuai kebutuhan

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    }

    await userModel.update(userId, { password: defaultPassword }); // Model will hash this

    return res.status(200).json({
      error: false,
      message: `Password berhasil direset ke default: ${defaultPassword}`,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

module.exports = router;
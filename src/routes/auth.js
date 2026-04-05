const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user"); // Import User Model

const router = express.Router();
const userModel = new User();

// ===== Register =====
router.post("/register", async (req, res) => {
  try {
    // console.log("=== REGISTRATION REQUEST ===");
    const { nama, email, password, nohp, role, kelas, posisi, nip, mapel } = req.body;

    // 1. Validasi Input
    if (!nama || !email || !password || !nohp || !role) {
      return res.status(400).json({
        error: true,
        message: "Field wajib: nama, email, password, nohp, role",
      });
    }

    const allowedRoles = ["siswa", "guru", "admin", "petugas"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: true, message: "Role tidak valid" });
    }

    // 2. Cek Email Sudah Ada (menggunakan model)
    const existingUser = await userModel.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: true, message: "Email sudah terdaftar" });
    }

    // 3. Siapkan Data User
    const newUserPayload = {
      nama: nama.toLowerCase(),
      email: email.toLowerCase(),
      password, // Akan di-hash oleh model
      nohp,
      role,
    };

    // Tambah field berdasarkan role
    if (role === "siswa") newUserPayload.kelas = kelas;
    if (role === "petugas") newUserPayload.posisi = posisi;
    if (role === "guru" || role === "admin") {
      newUserPayload.nip = nip;
      if (mapel) newUserPayload.mapel = mapel;
    }

    // 4. Buat User (menggunakan model)
    const createdUser = await userModel.create(newUserPayload);

    // console.log("User created successfully");
    return res.status(201).json({
      error: false,
      message: "Registrasi berhasil",
      result: createdUser,
    });
  } catch (err) {
    console.error("=== REGISTRATION ERROR ===", err);
    return res.status(500).json({
      error: true,
      message: "Terjadi kesalahan pada server",
      errorDetail: process.env.NODE_ENV === 'development' ? err.message : 'Silakan coba lagi nanti.'
    });
  }
});

// ===== Login =====
router.post("/login", async (req, res) => {
  try {
    // console.log("=== LOGIN REQUEST ===");
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: true,
        message: "Email dan password wajib diisi",
      });
    }

    // 1. Cari User (menggunakan model)
    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: true, message: "Email atau password salah" });
    }

    // 2. Bandingkan Password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: true, message: "Email atau password salah" });
    }

    // 3. Validasi JWT Secret
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not defined in .env file");
      return res.status(500).json({ error: true, message: "Konfigurasi server tidak valid" });
    }

    // 4. Generate Token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    // 5. Kirim Response
    const { password: _, ...userWithoutPassword } = user;
    // console.log("Login successful for user:", user.email);

    return res.status(200).json({
      error: false,
      message: "Login berhasil",
      result: {
        ...userWithoutPassword,
        token,
      },
    });
  } catch (err) {
    console.error("=== LOGIN ERROR ===", err);
    return res.status(500).json({
      error: true,
      message: "Terjadi kesalahan pada server",
      errorDetail: process.env.NODE_ENV === 'development' ? err.message : 'Silakan coba lagi nanti.'
    });
  }
});

module.exports = router;
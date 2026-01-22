// src/routes/pengembalian.js
const express = require("express");
const { v4: uuidv4 } = require("uuid");
const db = require("../utils/firestore"); // CHANGE 1: Import the entire db object
const { verifyToken } = require("../middlewares/auth");
const { verifyAlatAccess } = require("../middlewares/alat");

const router = express.Router();

// CHANGE 2: Use db.collection() to get references
const peminjamanRef = db.collection("peminjaman");
const pengembalianRef = db.collection("pengembalian");
const alatRef = db.collection("alat");

// Tambah pengembalian alat
router.post("/", verifyToken, verifyAlatAccess, async (req, res) => {
  try {
    const { peminjamanId, kondisiAlat, keterangan } = req.body;

    if (!peminjamanId || !kondisiAlat) {
      return res.status(400).json({
        error: true,
        message: "Field peminjamanId dan kondisiAlat wajib diisi",
      });
    }

    // Cek peminjaman ada dan status belum dikembalikan
    const peminjamanDoc = await peminjamanRef.doc(peminjamanId).get();
    if (!peminjamanDoc.exists) {
      return res.status(404).json({ error: true, message: "Peminjaman tidak ditemukan" });
    }
    const peminjamanData = peminjamanDoc.data();

    if (peminjamanData.status === "dikembalikan") {
      return res.status(400).json({ error: true, message: "Alat sudah dikembalikan" });
    }

    // Simpan data pengembalian
    const id = uuidv4();
    const tanggalPengembalian = new Date().toISOString();

    const newPengembalian = {
      id,
      peminjamanId,
      tanggalPengembalian,
      kondisiAlat: kondisiAlat.toLowerCase().trim(),
      keterangan: keterangan || "",
      createdAt: tanggalPengembalian,
      dikembalikanOleh: req.user.userId, // referensi user yg mengembalikan
    };

    await pengembalianRef.doc(id).set(newPengembalian);

    // Update status peminjaman jadi dikembalikan
    await peminjamanRef.doc(peminjamanId).update({
      status: "dikembalikan",
      tanggalPengembalian,
    });

    // Update stok alat (tambah stok)
    const alatId = peminjamanData.alatId;
    const alatDoc = await alatRef.doc(alatId).get();
    if (alatDoc.exists) {
      const alatData = alatDoc.data();
      const newStok = (alatData.stok || 0) + peminjamanData.jumlah;
      await alatRef.doc(alatId).update({ stok: newStok });
    }

    return res.status(201).json({
      error: false,
      message: "Pengembalian berhasil dicatat",
      result: newPengembalian,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// Get list pengembalian (bisa filter by user)
router.get("/", verifyToken, verifyAlatAccess, async (req, res) => {
  try {
    const snapshot = await pengembalianRef.get();

    const list = [];
    snapshot.forEach(doc => list.push(doc.data()));

    return res.status(200).json({
      error: false,
      message: "Berhasil mengambil daftar pengembalian",
      result: list,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

// Get pengembalian by id
router.get("/:id", verifyToken, verifyAlatAccess, async (req, res) => {
  try {
    const pengembalianDoc = await pengembalianRef.doc(req.params.id).get();
    if (!pengembalianDoc.exists) {
      return res.status(404).json({ error: true, message: "Pengembalian tidak ditemukan" });
    }

    return res.status(200).json({
      error: false,
      message: "Berhasil mengambil data pengembalian",
      result: pengembalianDoc.data(),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: true, message: "Server error" });
  }
});

module.exports = router;
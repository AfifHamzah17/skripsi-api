// src/routes/laporan.js
const express = require("express");
const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/auth");
const db = require("../utils/firestore"); // CHANGE 1: Import the entire db object

const router = express.Router();

// CHANGE 2: Use db.collection() to get references
const peminjamanRef = db.collection("peminjaman");
const userRef = db.collection("users");
const alatRef = db.collection("alat");

// Helper function: ambil data user dan alat untuk peminjaman tertentu
async function enrichPeminjaman(peminjamanData) {
  // Ambil user
  const userDoc = await userRef.doc(peminjamanData.userId).get();
  const user = userDoc.exists ? userDoc.data() : null;

  // Ambil alat
  const alatDoc = await alatRef.doc(peminjamanData.alatId).get();
  const alat = alatDoc.exists ? alatDoc.data() : null;

  return {
    ...peminjamanData,
    user: user ? { id: user.id, nama: user.nama, email: user.email, role: user.role } : null,
    alat: alat ? { id: alat.id, nama: alat.nama, kondisi: alat.kondisi } : null,
  };
}

// GET laporan peminjaman (admin & petugas)
router.get("/", verifyToken, checkRole(["admin", "petugas"]), async (req, res) => {
  try {
    // Optional query filter: ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&status=&userId=
    const { startDate, endDate, status, userId } = req.query;

    let query = peminjamanRef;

    if (status) query = query.where("status", "==", status);
    if (userId) query = query.where("userId", "==", userId);
    
    // IMPROVEMENT 1: Convert string dates to Date objects for accurate Firestore comparison
    if (startDate) query = query.where("tanggalPinjam", ">=", new Date(startDate));
    if (endDate) query = query.where("tanggalPinjam", "<=", new Date(endDate));

    const snapshot = await query.get();

    // IMPROVEMENT 2: Use Promise.all for much better performance
    // Instead of awaiting each enrichment one by one, we run them all in parallel.
    const enrichmentPromises = snapshot.docs.map(doc => {
      const data = { id: doc.id, ...doc.data() }; // Include document ID in the data
      return enrichPeminjaman(data);
    });

    const laporan = await Promise.all(enrichmentPromises);

    res.status(200).json({
      error: false,
      message: "Laporan peminjaman berhasil diambil",
      result: laporan,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: true, message: "Server error" });
  }
});

module.exports = router;
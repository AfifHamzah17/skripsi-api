// src/routes/notifikasi.js
const express = require("express");
const { verifyToken } = require("../middlewares/auth");
const Notification = require("../middlewares/notifikasi");
const db = require("../utils/firestore"); // CHANGE 1: Import the real db object

const router = express.Router();

// CHANGE 2: Remove the mock object and pass the real 'db' directly
const notificationModel = new Notification(db);

// Ambil semua notifikasi user (user yang login)
router.get("/", verifyToken, async (req, res) => {
  try {
    // NOTE: Check if your auth middleware puts the user ID in req.user.id or req.user.userId
    // Be consistent with your other files. Let's assume it's req.user.userId for consistency.
    const userId = req.user.userId; 
    const notifications = await notificationModel.getByUser(userId);
    res.json({ error: false, notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: true, message: "Server error" });
  }
});

// Tandai notifikasi sudah dibaca
router.post("/:id/read", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId; // NOTE: Same consistency check here
    const notificationId = req.params.id;

    // Optional: bisa cek kalau notifikasi tersebut milik user ini, supaya aman
    const notifications = await notificationModel.getByUser(userId);
    if (!notifications.find(n => n.id === notificationId)) {
      return res.status(403).json({ error: true, message: "Akses ditolak" });
    }

    await notificationModel.markAsRead(notificationId);
    res.json({ error: false, message: "Notifikasi berhasil ditandai sudah dibaca" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: true, message: "Server error" });
  }
});

module.exports = router;
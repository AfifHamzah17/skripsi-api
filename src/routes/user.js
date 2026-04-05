const express = require("express");
const { verifyToken, checkRole } = require("../middlewares/auth");
const userController = require("../controllers/userController");
const upload = require("../middlewares/upload");
const router = express.Router();

router.get("/petugas-contacts", verifyToken, async (req, res) => {
  try {
    const db = require("../utils/firestore");
    const s = await db.collection("users").where("role", "==", "petugas").get();
    res.json({ error: false, result: s.docs.map(d => { const x = d.data(); return { id: d.id, nama: x.nama, nohp: x.nohp, email: x.email, foto: x.foto }; }).filter(c => c.nohp) });
  } catch (e) { res.status(500).json({ error: true, message: e.message }); }
});

router.get("/", verifyToken, checkRole("petugas", "admin"), userController.getAllUsers);
router.post("/", verifyToken, checkRole("petugas", "admin"), userController.createUser);
router.delete("/:id", verifyToken, checkRole("petugas", "admin"), userController.deleteUser);
router.post("/:id/reset-password", verifyToken, checkRole("petugas", "admin"), userController.resetPassword);
router.get("/profile/:id", verifyToken, userController.getUserProfile);
router.put("/profile/:id", verifyToken, userController.updateOwnProfile);

router.put("/profile/:id/avatar", verifyToken, async (req, res) => {
  try {
    const db = require("../utils/firestore");
    const rid = req.user.uid || req.user.id;
    const tid = req.params.id;
    if (req.user.role === "guru" && rid !== tid) return res.status(403).json({ error: true, message: "Guru hanya bisa edit avatar sendiri" });
    const { foto } = req.body;
    console.log(`[AVATAR] tid:${tid} foto:${foto ? foto.length + 'chars' : 'MISSING'}`);
    if (!foto) return res.status(400).json({ error: true, message: "Foto wajib diisi" });
    await db.collection("users").doc(tid).update({ foto, updatedAt: new Date().toISOString() });
    res.json({ error: false, message: "Avatar diperbarui" });
  } catch (e) {
    console.error('[AVATAR] ERROR:', e.message);
    res.status(500).json({ error: true, message: e.message });
  }
});

router.post("/:id/avatar", verifyToken, checkRole("petugas", "admin"), upload.single("gambar"), userController.uploadAvatar);
router.get("/:id", verifyToken, checkRole("petugas", "admin"), userController.getUserById);
router.put("/:id", verifyToken, checkRole("petugas", "admin"), userController.updateUser);

module.exports = router;
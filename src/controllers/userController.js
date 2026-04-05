const User = require("../models/user");
const Teacher = require("../models/guru");

const getAllUsers = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    const au = await um.findAll(), at = await tm.findAll();
    const merged = au.map(u => { if (u.role === 'guru') { const t = at.find(x => x.userId === u.id); if (t) return { ...u, mapel: t.mapel }; } return u; });
    return res.status(200).json({ error: false, users: merged });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const getUserById = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    const u = await um.findById(req.params.id);
    if (!u) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    if (u.role === 'guru') { const t = await tm.findByUserId(req.params.id); if (t) return res.status(200).json({ error: false, user: { ...u, mapel: t.mapel } }); }
    return res.status(200).json({ error: false, user: u });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const createUser = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    let { nama, email, password, nohp, role, kelas, posisi, nip, mapel, nisn } = req.body;
    if (!nama || !email || !password || !nohp || !role) return res.status(400).json({ error: true, message: "Field wajib: nama, email, password, nohp, role" });
    email = email.toLowerCase(); nama = nama.toLowerCase();
    if (!["siswa", "guru", "admin", "petugas"].includes(role)) return res.status(400).json({ error: true, message: "Role tidak valid" });
    if (!/^(?=.*[A-Z])(?=.*[\d\W]).{8,}$/.test(password)) return res.status(400).json({ error: true, message: "Password minimal 8 karakter, dengan huruf besar & angka/simbol" });
    if (await um.findByEmail(email)) return res.status(400).json({ error: true, message: "Email sudah terdaftar" });
    const p = { nama, email, password, nohp, role, createdAt: new Date().toISOString() };
    if (role === "siswa") { p.kelas = kelas; p.nisn = nisn; }
    if (role === "petugas" && posisi) p.posisi = posisi;
    if (role === "guru" || role === "admin") { if (nip) p.nip = nip; }
    const cu = await um.create(p);
    if (role === 'guru' && mapel && Array.isArray(mapel) && mapel.length > 0) { try { await tm.create({ userId: cu.id, mapel, createdAt: new Date().toISOString() }); } catch (e) { console.error('Teacher create:', e.message); } }
    return res.status(201).json({ error: false, message: "User berhasil dibuat", user: cu });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const updateUser = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    const uid = req.params.id;
    let { nama, email, nohp, role, kelas, posisi, nip, mapel, nisn } = req.body;
    const eu = await um.findById(uid);
    if (!eu) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    if (email) email = email.toLowerCase();
    if (nama) nama = nama.toLowerCase();
    if (email && email !== eu.email && await um.findByEmail(email)) return res.status(400).json({ error: true, message: "Email sudah terdaftar oleh user lain" });
    if (role && !["siswa", "guru", "admin", "petugas"].includes(role)) return res.status(400).json({ error: true, message: "Role tidak valid" });
    const p = { updatedAt: new Date().toISOString() };
    if (nama) p.nama = nama;
    if (email) p.email = email;
    if (nohp) p.nohp = nohp;
    if (role) p.role = role;
    // FIX: hanya set field relevan per role, jangan set null
    if (role === "siswa") { if (kelas !== undefined) p.kelas = kelas; if (nisn !== undefined) p.nisn = nisn; }
    if (role === "petugas") { if (posisi !== undefined) p.posisi = posisi; }
    if (role === "guru" || role === "admin") { if (nip !== undefined) p.nip = nip; }
    await um.update(uid, p);
    if (role === 'guru' && mapel) { try { const et = await tm.findByUserId(uid); if (et) await tm.update(et.id, { mapel, updatedAt: new Date().toISOString() }); else await tm.create({ userId: uid, mapel, createdAt: new Date().toISOString() }); } catch (e) { console.error('Teacher update:', e.message); } }
    return res.status(200).json({ error: false, message: "User berhasil diperbarui" });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const deleteUser = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    const u = await um.findById(req.params.id);
    if (!u) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    if (u.role === 'guru') { try { const t = await tm.findByUserId(req.params.id); if (t) await tm.delete(t.id); } catch (e) {} }
    if (u.foto) { try { const { deleteFromBucket } = require("../utils/scriptBucket"); await deleteFromBucket(u.foto); } catch (e) {} }
    await um.delete(req.params.id);
    return res.status(200).json({ error: false, message: "User berhasil dihapus" });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const resetPassword = async (req, res) => {
  try {
    const um = new User();
    const { newPassword } = req.body;
    if (!newPassword) return res.status(400).json({ error: true, message: "Password baru harus diisi" });
    if (!/^(?=.*[A-Z])(?=.*[\d\W]).{8,}$/.test(newPassword)) return res.status(400).json({ error: true, message: "Password minimal 8 karakter, dengan huruf besar & angka/simbol" });
    if (!await um.findById(req.params.id)) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    await um.update(req.params.id, { password: newPassword });
    return res.status(200).json({ error: false, message: "Password berhasil direset" });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const getUserProfile = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    const u = await um.findById(req.params.id);
    if (!u) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    let mapel = null, stats = { totalPinjam: 0, dipinjam: 0, selesai: 0 };
    if (u.role === 'guru') { const t = await tm.findByUserId(req.params.id); if (t) mapel = t.mapel; }
    try { const Pm = require("../models/peminjaman"); const rows = await new Pm().findByUserId(req.params.id); if (Array.isArray(rows)) stats = { totalPinjam: rows.length, dipinjam: rows.filter(r => r.status === "disetujui").length, selesai: rows.filter(r => r.status === "kembali").length }; } catch (e) {}
    return res.status(200).json({ error: false, user: { ...u, mapel }, statistics: stats });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const updateOwnProfile = async (req, res) => {
  try {
    const um = new User(), tm = new Teacher();
    const uid = req.params.id;
    if (req.user.id !== uid && req.user.role !== "petugas" && req.user.role !== "admin") return res.status(403).json({ error: true, message: "Anda tidak bisa mengedit profil orang lain" });
    const eu = await um.findById(uid);
    if (!eu) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    let { nama, email, nohp, nip, nisn, kelas, mapel } = req.body;
    if (email) email = email.toLowerCase();
    if (nama) nama = nama.toLowerCase();
    if (email && email !== eu.email && await um.findByEmail(email)) return res.status(400).json({ error: true, message: "Email sudah terdaftar oleh user lain" });
    // FIX: hanya set field yang explicit dikirim, jangan set null
    const p = { updatedAt: new Date().toISOString() };
    if (nama) p.nama = nama;
    if (email !== undefined) p.email = email;
    if (nohp !== undefined) p.nohp = nohp;
    if (nip !== undefined) p.nip = nip;
    if (req.user.role === "petugas" || req.user.role === "admin") { if (nisn !== undefined) p.nisn = nisn; if (kelas !== undefined) p.kelas = kelas; }
    await um.update(uid, p);
    if (eu.role === 'guru' && mapel !== undefined) {
      const pm = Array.isArray(mapel) ? mapel : typeof mapel === "string" ? mapel.split(",").map(s => s.trim()).filter(Boolean) : mapel;
      try { const t = await tm.findByUserId(uid); if (t) await tm.update(t.id, { mapel: pm, updatedAt: new Date().toISOString() }); else if (pm.length > 0) await tm.create({ userId: uid, mapel: pm, createdAt: new Date().toISOString() }); } catch (e) { console.error(e); }
    }
    const uu = await um.findById(uid);
    let fm = null;
    if (uu.role === 'guru') { const t = await tm.findByUserId(uid); if (t) fm = t.mapel; }
    return res.status(200).json({ error: false, message: "Profil berhasil diperbarui", user: { ...uu, mapel: fm } });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

const uploadAvatar = async (req, res) => {
  try {
    const um = new User();
    const uid = req.params.id;
    if (req.user.id !== uid && req.user.role !== "petugas" && req.user.role !== "admin") return res.status(403).json({ error: true, message: "Anda tidak bisa mengubah foto orang lain" });
    if (!req.file) return res.status(400).json({ error: true, message: "File tidak ditemukan" });
    const u = await um.findById(uid);
    if (!u) return res.status(404).json({ error: true, message: "User tidak ditemukan" });
    let fotoUrl = null;
    try {
      const { uploadToBucket, deleteFromBucket } = require("../utils/scriptBucket");
      if (u.foto) await deleteFromBucket(u.foto);
      const ext = req.file.originalname.split(".").pop();
      fotoUrl = await uploadToBucket({ buffer: req.file.buffer, filename: `${uid}-${Date.now()}.${ext}`, mimetype: req.file.mimetype, subfolder: "profile" });
    } catch (ue) { console.error("Upload error:", ue.message); return res.status(500).json({ error: true, message: "Gagal mengupload gambar: " + ue.message }); }
    if (!fotoUrl) return res.status(500).json({ error: true, message: "URL foto tidak ditemukan" });
    await um.update(uid, { foto: fotoUrl });
    return res.status(200).json({ error: false, message: "Foto profil berhasil diperbarui", url: fotoUrl });
  } catch (e) { console.error(e); return res.status(500).json({ error: true, message: "Server error" }); }
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, deleteUser, resetPassword, getUserProfile, updateOwnProfile, uploadAvatar };
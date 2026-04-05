class UserService {
  constructor(db) { this.db = db; this.ref = this.db.collection("users"); }
  async getGuruById(userId) { const d = await this.ref.doc(userId).get(); if (!d.exists || d.data().role !== "guru") return null; return d.data(); }
  async getAllKelas() { const s = await this.ref.where("role", "==", "siswa").get(); const m = {}; s.forEach(d => { const { kelas } = d.data(); if (kelas) m[kelas] = (m[kelas] || 0) + 1; }); return m; }
}
module.exports = UserService;
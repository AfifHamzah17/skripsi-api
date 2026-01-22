// services/user-service.js
class UserService {
  constructor(db) {
    this.db = db;
    this.userRef = this.db.collection("users");
  }

  async getGuruById(userId) {
    const doc = await this.userRef.doc(userId).get();
    if (!doc.exists) return null;
    const user = doc.data();
    if (user.role !== "guru") return null;
    return user;
  }

  async getAllKelas() {
    // Asumsikan kelas ada di user yang role siswa
    const snapshot = await this.userRef.where("role", "==", "siswa").get();
    const kelasMap = {};
    snapshot.forEach(doc => {
      const { kelas } = doc.data();
      if (kelas) kelasMap[kelas] = (kelasMap[kelas] || 0) + 1;
    });
    return kelasMap;
  }
}

module.exports = UserService;

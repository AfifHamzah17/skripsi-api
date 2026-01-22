// services/AlatService.js
class AlatService {
  constructor(db) {
    this.db = db;
    this.alatRef = this.db.collection("alat");
  }

  async getAlatById(alatId) {
    const doc = await this.alatRef.doc(alatId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
  }

  async getAllAlat() {
    const snapshot = await this.alatRef.get();
    const alats = [];
    snapshot.forEach(doc => {
      alats.push({ id: doc.id, ...doc.data() });
    });
    return alats;
  }

  async createAlat(alatData) {
    const docRef = this.alatRef.doc();
    await docRef.set(alatData);
    return { id: docRef.id, ...alatData };
  }

  async updateAlat(alatId, alatData) {
    await this.alatRef.doc(alatId).update(alatData);
    const updatedDoc = await this.alatRef.doc(alatId).get();
    return { id: updatedDoc.id, ...updatedDoc.data() };
  }

  async deleteAlat(alatId) {
    await this.alatRef.doc(alatId).delete();
    return true;
  }

  async updateStok(alatId, quantity) {
    const alat = await this.getAlatById(alatId);
    if (!alat) {
      throw new Error("Alat not found");
    }
    
    const newStok = alat.stok + quantity;
    await this.alatRef.doc(alatId).update({ stok: newStok });
    
    const updatedAlat = await this.getAlatById(alatId);
    return updatedAlat;
  }
}

module.exports = AlatService;
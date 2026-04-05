// src/models/alat.js
const { createDocument, getDocumentById, getAllDocuments, queryDocuments, updateDocument, deleteDocument } = require("../utils/firestore");
const { uploadToBucket, deleteFromBucket } = require("../utils/scriptBucket");

class Alat {
  constructor() { this.collectionName = "alat"; }

  async uploadImage(file, filename) {
    return uploadToBucket({ buffer: file.buffer, filename, mimetype: file.mimetype, subfolder: "alat" });
  }

  async deleteImage(imageUrl) {
    return deleteFromBucket(imageUrl);
  }

  async create(data) {
    try {
      const alatData = { ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), kondisiStok: data.kondisiStok || { baik: data.stok || 0, kurang: 0, rusak: 0 }, riwayatPinjam: [], totalPinjam: 0, sedangDipinjam: 0 };
      return await createDocument(this.collectionName, alatData);
    } catch (error) { console.error("Error creating alat:", error); throw error; }
  }

  async findAll() {
    try { const alats = await getAllDocuments(this.collectionName); return alats.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); }
    catch (error) { console.error("Error getting all alat:", error); throw error; }
  }

  async findById(id) {
    try { return await getDocumentById(this.collectionName, id); }
    catch (error) { console.error("Error finding alat by ID:", error); throw error; }
  }

  async search(query) {
    try {
      const alatList = await getAllDocuments(this.collectionName);
      const q = query.toLowerCase();
      return alatList.filter(a => a.nama.toLowerCase().includes(q) || a.merek?.toLowerCase().includes(q) || a.deskripsi?.toLowerCase().includes(q) || a.kategori?.toLowerCase().includes(q));
    } catch (error) { console.error("Error searching alat:", error); throw error; }
  }

  async filterByCategory(category) {
    try { return await queryDocuments(this.collectionName, [{ field: "kategori", operator: "==", value: category }]); }
    catch (error) { console.error("Error filtering alat:", error); throw error; }
  }

  async getByStockStatus(status) {
    try {
      const alatList = await getAllDocuments(this.collectionName);
      switch (status) {
        case 'tersedia': return alatList.filter(a => a.stok > 10);
        case 'terbatas': return alatList.filter(a => a.stok > 0 && a.stok <= 10);
        case 'habis': return alatList.filter(a => a.stok === 0);
        default: return alatList;
      }
    } catch (error) { console.error("Error filtering alat:", error); throw error; }
  }

  async update(id, data) {
    try {
      const existing = await getDocumentById(this.collectionName, id);
      if (!existing) throw new Error("Alat not found");
      return await updateDocument(this.collectionName, id, { ...data, updatedAt: new Date().toISOString() });
    } catch (error) { console.error("Error updating alat:", error); throw error; }
  }

  async updateStok(id, quantity) {
    try {
      const alat = await getDocumentById(this.collectionName, id);
      if (!alat) throw new Error("Alat not found");
      const newStok = alat.stok + quantity;
      if (newStok < 0) throw new Error("Stok tidak boleh kurang dari 0");
      return await updateDocument(this.collectionName, id, { stok: newStok, updatedAt: new Date().toISOString() });
    } catch (error) { console.error("Error updating stok:", error); throw error; }
  }

  async updateKondisiStok(id, dari, ke, jumlah) {
    try {
      const alat = await getDocumentById(this.collectionName, id);
      if (!alat) throw new Error("Alat tidak ditemukan");
      let ks = alat.kondisiStok || { baik: 0, kurang: 0, rusak: 0 };
      if (ks[dari]) ks[dari] = Math.max(0, ks[dari] - jumlah);
      ks[ke] = (ks[ke] || 0) + jumlah;
      return await updateDocument(this.collectionName, id, { kondisiStok: ks, updatedAt: new Date().toISOString() });
    } catch (error) { console.error("Error updating kondisi stok:", error); throw error; }
  }

  async addRiwayatPinjam(id, riwayat) {
    try {
      const alat = await getDocumentById(this.collectionName, id);
      if (!alat) throw new Error("Alat tidak ditemukan");
      const newRiwayat = { ...riwayat, id: Date.now().toString(), timestamp: new Date().toISOString() };
      return await updateDocument(this.collectionName, id, { riwayatPinjam: [...(alat.riwayatPinjam || []), newRiwayat], totalPinjam: (alat.totalPinjam || 0) + 1, updatedAt: new Date().toISOString() });
    } catch (error) { console.error("Error adding riwayat:", error); throw error; }
  }

  async delete(id) {
    try {
      const alat = await getDocumentById(this.collectionName, id);
      if (alat?.gambar) await this.deleteImage(alat.gambar); // Anti-orphan saat hapus alat
      await deleteDocument(this.collectionName, id);
      return true;
    } catch (error) { console.error("Error deleting alat:", error); throw error; }
  }

  async getStatistics() {
    try {
      const list = await getAllDocuments(this.collectionName);
      return {
        totalAlat: list.length,
        totalStok: list.reduce((s, a) => s + a.stok, 0),
        alatTersedia: list.filter(a => a.stok > 10).length,
        alatTerbatas: list.filter(a => a.stok > 0 && a.stok <= 10).length,
        alatHabis: list.filter(a => a.stok === 0).length,
        mostBorrowed: list.filter(a => a.totalPinjam > 0).sort((a, b) => b.totalPinjam - a.totalPinjam).slice(0, 5)
      };
    } catch (error) { console.error("Error getting stats:", error); throw error; }
  }
}

module.exports = Alat;
// src/models/peminjaman.js
const { createDocument, getDocumentById, getAllDocuments, queryDocuments, updateDocument, deleteDocument } = require("../utils/firestore");
const Guru = require("./guru");
const Alat = require("./alat");
const User = require("./user");
class Peminjaman {
  constructor() { this.collectionName = "peminjaman"; }
  async create(data) {
    try {
      const guruModel = new Guru();
      const gurus = await guruModel.findByMapel(data.mapel);
      if (!gurus || gurus.length === 0) throw new Error(`Guru untuk mapel ${data.mapel} tidak ditemukan`);
      const selectedGuru = gurus[0];
      const peminjamanData = { ...data, guruId: selectedGuru.id, tanggalPeminjaman: new Date().toISOString(), status: "pending" };
      return await createDocument(this.collectionName, peminjamanData);
    } catch (error) { console.error("Error creating peminjaman:", error); throw error; }
  }
  async findAll() { try { return await getAllDocuments(this.collectionName); } catch (error) { console.error("Error getting all peminjaman:", error); throw error; } }
  async findById(id) { try { return await getDocumentById(this.collectionName, id); } catch (error) { console.error("Error finding peminjaman by ID:", error); throw error; } }
  async findByUserId(userId) {
    try {
      if (!userId) return null;
      const list = await queryDocuments(this.collectionName, [{ field: "userId", operator: "==", value: userId }]);
      return list.length === 0 ? null : list;
    } catch (error) { console.error("Error finding peminjaman by user ID:", error); throw error; }
  }
  async findByGuruId(guruId) {
    try {
      if (!guruId) return null;
      const list = await queryDocuments(this.collectionName, [{ field: "guruId", operator: "==", value: guruId }]);
      return list.length === 0 ? null : list;
    } catch (error) { console.error("Error finding peminjaman by guru ID:", error); throw error; }
  }
  async update(id, data) { try { return await updateDocument(this.collectionName, id, data); } catch (error) { console.error("Error updating peminjaman:", error); throw error; } }
  async updateStatus(id, status, tanggalPengembalian = null) {
    try {
      const updateData = { status };
      if (tanggalPengembalian) updateData.tanggalPengembalian = tanggalPengembalian;
      return await updateDocument(this.collectionName, id, updateData);
    } catch (error) { console.error("Error updating peminjaman status:", error); throw error; }
  }
  async returnPeminjamanWithCondition(id, condition, tanggalPengembalian, extraData = {}) {
    try {
      const updateData = { status: 'kembali', kondisiPengembalian: condition, tanggalPengembalian: tanggalPengembalian || new Date().toISOString(), updatedAt: new Date().toISOString(), ...extraData };
      return await updateDocument(this.collectionName, id, updateData);
    } catch (error) { console.error("Error in returnPeminjamanWithCondition:", error); throw error; }
  }
  async delete(id) { try { await deleteDocument(this.collectionName, id); return true; } catch (error) { console.error("Error deleting peminjaman:", error); throw error; } }
  async findByStatus(status) { try { return await queryDocuments(this.collectionName, [{ field: "status", operator: "==", value: status }]); } catch (error) { console.error("Error finding peminjaman by status:", error); throw error; } }
  async findByDateRange(startDate, endDate) { try { return await queryDocuments(this.collectionName, [{ field: "tanggalPeminjaman", operator: ">=", value: startDate }, { field: "tanggalPeminjaman", operator: "<=", value: endDate }]); } catch (error) { console.error("Error finding peminjaman by date range:", error); throw error; } }
}
module.exports = Peminjaman;
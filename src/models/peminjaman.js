// src/models/peminjaman-model.js
const { 
  createDocument, 
  getDocumentById, 
  getAllDocuments, 
  queryDocuments, 
  updateDocument, 
  deleteDocument 
} = require("../utils/firestore");
const Guru = require("./guru");
const Alat = require("./alat");
const User = require("./user");

class Peminjaman {
  constructor() {
    this.collectionName = "peminjaman";
  }

  // Create peminjaman
  async create(data) {
    try {
      console.log("Creating new peminjaman:", data);
      
      // Cari guru berdasarkan mapel
      const guruModel = new Guru();
      const gurus = await guruModel.findByMapel(data.mapel);
      if (!gurus || gurus.length === 0) {
        throw new Error(`Guru untuk mapel ${data.mapel} tidak ditemukan`);
      }
      
      // Jika ada lebih dari satu guru, pilih guru pertama
      const selectedGuru = gurus[0];
      
      // Tambahkan guruId ke data peminjaman
      const peminjamanData = {
        ...data,
        guruId: selectedGuru.id,
        tanggalPeminjaman: new Date().toISOString(),
        status: "pending"
      };
      
      const peminjaman = await createDocument(this.collectionName, peminjamanData);
      console.log("Peminjaman created successfully:", peminjaman);
      return peminjaman;
    } catch (error) {
      console.error("Error creating peminjaman:", error);
      throw error;
    }
  }

  // Find all peminjaman
  async findAll() {
    try {
      console.log("Getting all peminjaman");
      const peminjamanList = await getAllDocuments(this.collectionName);
      // PERBAIKAN: Pastikan nama variabel sudah benar
      console.log("Found peminjaman list:", peminjamanList);
      return peminjamanList;
    } catch (error) {
      console.error("Error getting all peminjaman:", error);
      throw error;
    }
  }

  // Find peminjaman by ID
  async findById(id) {
    try {
      console.log("Finding peminjaman by ID:", id);
      const peminjaman = await getDocumentById(this.collectionName, id);
      console.log("Found peminjaman:", peminjaman);
      return peminjaman;
    } catch (error) {
      console.error("Error finding peminjaman by ID:", error);
      throw error;
    }
  }

  // Find peminjaman by user ID
  async findByUserId(userId) {
    try {
      console.log("Finding peminjaman by user ID:", userId);
      
      if (!userId) {
        console.log("ERROR: User ID is undefined or null");
        return null;
      }
      
      const peminjamanList = await queryDocuments(this.collectionName, [
        { field: "userId", operator: "==", value: userId }
      ]);
      
      console.log(`Query result for userId ${userId}:`, peminjamanList);
      
      if (peminjamanList.length === 0) {
        console.log("Peminjaman not found with user ID:", userId);
        return null;
      }
      
      console.log("Peminjaman found:", peminjamanList);
      return peminjamanList;
    } catch (error) {
      console.error("Error finding peminjaman by user ID:", error);
      throw error;
    }
  }

  // Find peminjaman by guru ID
  async findByGuruId(guruId) {
    try {
      console.log("Finding peminjaman by guru ID:", guruId);
      
      if (!guruId) {
        console.log("ERROR: Guru ID is undefined or null");
        return null;
      }
      
      const peminjamanList = await queryDocuments(this.collectionName, [
        { field: "guruId", operator: "==", value: guruId }
      ]);
      
      console.log(`Query result for guruId ${guruId}:`, peminjamanList);
      
      if (peminjamanList.length === 0) {
        console.log("Peminjaman not found with guru ID:", guruId);
        return null;
      }
      
      console.log("Peminjaman found:", peminjamanList);
      return peminjamanList;
    } catch (error) {
      console.error("Error finding peminjaman by guru ID:", error);
      throw error;
    }
  }

  // Update peminjaman
  async update(id, data) {
    try {
      console.log("Updating peminjaman:", id, data);
      const updatedPeminjaman = await updateDocument(this.collectionName, id, data);
      console.log("Peminjaman updated successfully:", updatedPeminjaman);
      return updatedPeminjaman;
    } catch (error) {
      console.error("Error updating peminjaman:", error);
      throw error;
    }
  }

  // Update status peminjaman
  async updateStatus(id, status, tanggalPengembalian = null) {
    try {
      console.log("Updating peminjaman status:", id, status);
      
      const updateData = { status };
      if (tanggalPengembalian) {
        updateData.tanggalPengembalian = tanggalPengembalian;
      }
      
      const updatedPeminjaman = await updateDocument(this.collectionName, id, updateData);
      console.log("Peminjaman status updated successfully:", updatedPeminjaman);
      return updatedPeminjaman;
    } catch (error) {
      console.error("Error updating peminjaman status:", error);
      throw error;
    }
  }

  // Return peminjaman with condition
  async returnPeminjamanWithCondition(id, condition) {
    try {
      console.log("Returning peminjaman with condition:", id, condition);
      
      const updateData = { 
        status: "kembali", 
        kondisiPengembalian: condition,
        tanggalPengembalian: new Date().toISOString()
      };
      
      const updatedPeminjaman = await updateDocument(this.collectionName, id, updateData);
      console.log("Peminjaman returned successfully:", updatedPeminjaman);
      return updatedPeminjaman;
    } catch (error) {
      console.error("Error returning peminjaman:", error);
      throw error;
    }
  }

  // Delete peminjaman
  async delete(id) {
    try {
      console.log("Deleting peminjaman:", id);
      await deleteDocument(this.collectionName, id);
      console.log("Peminjaman deleted successfully");
      return true;
    } catch (error) {
      console.error("Error deleting peminjaman:", error);
      throw error;
    }
  }

  // Find peminjaman by status
  async findByStatus(status) {
    try {
      console.log("Finding peminjaman by status:", status);
      
      const peminjamanList = await queryDocuments(this.collectionName, [
        { field: "status", operator: "==", value: status }
      ]);
      
      console.log(`Found ${peminjamanList.length} peminjaman with status ${status}`);
      return peminjamanList;
    } catch (error) {
      console.error("Error finding peminjaman by status:", error);
      throw error;
    }
  }

  // Find peminjaman by date range
  async findByDateRange(startDate, endDate) {
    try {
      console.log("Finding peminjaman by date range:", startDate, "to", endDate);
      
      const peminjamanList = await queryDocuments(this.collectionName, [
        { field: "tanggalPeminjaman", operator: ">=", value: startDate },
        { field: "tanggalPeminjaman", operator: "<=", value: endDate }
      ]);
      
      console.log(`Found ${peminjamanList.length} peminjaman in date range`);
      return peminjamanList;
    } catch (error) {
      console.error("Error finding peminjaman by date range:", error);
      throw error;
    }
  }
}

module.exports = Peminjaman;
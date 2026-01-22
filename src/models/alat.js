// src/models/Alat.js
const { 
  createDocument, 
  getDocumentById, 
  getAllDocuments, 
  updateDocument, 
  deleteDocument 
} = require("../utils/firestore");

class Alat {
  constructor() {
    this.collectionName = "alat";
  }

  // Create alat
  async create(data) {
    try {
      console.log("Creating new alat:", data);
      
      // Inisialisasi kondisiStok jika tidak ada
      const alatData = {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        kondisiStok: data.kondisiStok || {
          baik: data.stok || 0,
          kurang: 0,
          rusak: 0
        }
      };
      
      const alat = await createDocument(this.collectionName, alatData);
      console.log("Alat created successfully:", alat);
      return alat;
    } catch (error) {
      console.error("Error creating alat:", error);
      throw error;
    }
  }

  // Find all alat
  async findAll() {
    try {
      console.log("Getting all alat");
      const alats = await getAllDocuments(this.collectionName);
      return alats;
    } catch (error) {
      console.error("Error getting all alat:", error);
      throw error;
    }
  }

  // Find alat by ID
  async findById(id) {
    try {
      console.log("Finding alat by ID:", id);
      const alat = await getDocumentById(this.collectionName, id);
      return alat;
    } catch (error) {
      console.error("Error finding alat by ID:", error);
      throw error;
    }
  }

  // Update alat
  async update(id, data) {
    try {
      console.log("Updating alat:", id, data);
      
      // Ambil data alat terlebih dahulu
      const existingAlat = await getDocumentById(this.collectionName, id);
      if (!existingAlat) {
        throw new Error("Alat not found");
      }
      
      // Hanya update field yang diberikan, jangan merge semua data
      const updatedData = {
        ...data,
        updatedAt: new Date().toISOString()
      };
      
      const updatedAlat = await updateDocument(this.collectionName, id, updatedData);
      return updatedAlat;
    } catch (error) {
      console.error("Error updating alat:", error);
      throw error;
    }
  }

  // Update stok alat
  async updateStok(id, quantity) {
    try {
      console.log("Updating alat stock:", id, quantity);
      
      // Ambil data alat terlebih dahulu
      const alat = await getDocumentById(this.collectionName, id);
      if (!alat) {
        throw new Error("Alat not found");
      }
      
      // Hitung stok baru
      const newStok = alat.stok + quantity;
      if (newStok < 0) {
        throw new Error("Stok tidak boleh kurang dari 0");
      }
      
      // Update stok
      const updatedAlat = await updateDocument(this.collectionName, id, { 
        stok: newStok,
        updatedAt: new Date().toISOString()
      });
      
      return updatedAlat;
    } catch (error) {
      console.error("Error updating alat stock:", error);
      throw error;
    }
  }

  // Update kondisi stok alat
  async updateKondisiStok(id, kondisiDari, kondisiKe, jumlah) {
    try {
      console.log(`Updating alat stock condition: ${id}, dari ${kondisiDari} ke ${kondisiKe}, jumlah ${jumlah}`);
      
      // Ambil data alat terlebih dahulu
      const alat = await getDocumentById(this.collectionName, id);
      if (!alat) {
        throw new Error("Alat not found");
      }
      
      // Inisialisasi kondisiStok jika tidak ada
      let kondisiStok = alat.kondisiStok || { baik: 0, kurang: 0, rusak: 0 };
      
      // Kurangi dari kondisi asal
      if (kondisiStok[kondisiDari]) {
        kondisiStok[kondisiDari] = Math.max(0, kondisiStok[kondisiDari] - jumlah);
      }
      
      // Tambah ke kondisi tujuan
      kondisiStok[kondisiKe] = (kondisiStok[kondisiKe] || 0) + jumlah;
      
      // Update kondisi stok
      const updatedAlat = await updateDocument(this.collectionName, id, { 
        kondisiStok,
        updatedAt: new Date().toISOString()
      });
      
      return updatedAlat;
    } catch (error) {
      console.error("Error updating alat stock condition:", error);
      throw error;
    }
  }

  // Delete alat
  async delete(id) {
    try {
      console.log("Deleting alat:", id);
      await deleteDocument(this.collectionName, id);
      return true;
    } catch (error) {
      console.error("Error deleting alat:", error);
      throw error;
    }
  }
}

module.exports = Alat;
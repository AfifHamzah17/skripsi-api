// src/models/guru.js
const { 
  createDocument, 
  getDocumentById, 
  getAllDocuments, 
  queryDocuments, 
  updateDocument, 
  deleteDocument 
} = require("../utils/firestore");
const User = require("./user"); 

class Guru {
  constructor() {
    this.collectionName = "guru";
    this.userModel = new User(); // Buat instance model User
  }

  // Create guru
  async create(data) {
    try {
      // console.log("=== CREATE GURU DEBUG ===");
      // console.log("Creating new guru with data:", data);
      const guru = await createDocument(this.collectionName, data);
      // console.log("Guru created successfully:", guru);
      return guru;
    } catch (error) {
      console.error("Error creating guru:", error);
      throw error;
    }
  }

  // Find all guru
  async findAll() {
    try {
      // console.log("=== FIND ALL GURU DEBUG ===");
      // console.log("Getting all guru from collection:", this.collectionName);
      const guruList = await getAllDocuments(this.collectionName);
      // console.log(`Found ${guruList.length} guru(s)`);
      
      // Ambil data user untuk setiap guru
      const gurusWithUser = await Promise.all(
        guruList.map(async (guru) => {
          if (guru.userId) {
            try {
              const user = await this.userModel.findById(guru.userId);
              if (user) {
                // Gabungkan data user ke data guru
                return {
                  ...guru,
                  nama: user.nama,
                  email: user.email,
                  nip: user.nip
                };
              }
            } catch (error) {
              console.error(`Error fetching user for userId ${guru.userId}:`, error);
            }
          }
          // Kembalikan guru asli jika tidak ada user
          return guru;
        })
      );
      
      return gurusWithUser;
    } catch (error) {
      console.error("Error getting all guru:", error);
      throw error;
    }
  }

  // Find guru by ID
  async findById(id) {
    try {
      // console.log("=== FIND GURU BY ID DEBUG ===");
      // console.log("Finding guru by ID:", id);
      const guru = await getDocumentById(this.collectionName, id);
      
      // Ambil data user jika ada userId
      if (guru && guru.userId) {
        try {
          const user = await this.userModel.findById(guru.userId);
          if (user) {
            // Gabungkan data user ke data guru
            return {
              ...guru,
              nama: user.nama,
              email: user.email,
              nip: user.nip
            };
          }
        } catch (error) {
          console.error(`Error fetching user for userId ${guru.userId}:`, error);
        }
      }
      
      // console.log("Guru found:", guru);
      return guru;
    } catch (error) {
      console.error("Error finding guru by ID:", error);
      throw error;
    }
  }

  // Find guru by user ID
async findByUserId(userId) {
  try {
    if (!userId) return null;

    // Query ke Firestore
    const guruList = await queryDocuments(this.collectionName, [
      { field: "userId", operator: "==", value: userId }
    ]);
    
    if (!guruList || guruList.length === 0) {
      return null;
    }

    const guru = guruList[0];

    // Jika perlu data user
    if (guru.userId) {
        const user = await this.userModel.findById(guru.userId);
        if(user) {
            return {
                ...guru,
                nama: user.nama,
                email: user.email,
                nip: user.nip
            };
        }
    }
    
    return guru;

  } catch (error) {
    console.error("Error finding guru by user ID:", error);
    // PENTING: Kembalikan null, jangan throw error, agar controller tidak crash
    return null; 
  }
}

  // Find guru by NIP
  async findByNip(nip) {
    try {
      // console.log("=== FIND GURU BY NIP DEBUG ===");
      // console.log("Finding guru by NIP:", nip);
      
      if (!nip) {
        // console.log("ERROR: NIP is undefined or null");
        return null;
      }
      
      // Cari di koleksi users terlebih dahulu untuk mendapatkan userId
      const user = await this.userModel.findByNip(nip);
      if (!user) {
        // console.log("User not found with NIP:", nip);
        return null;
      }
      
      // Cari guru berdasarkan userId
      return this.findByUserId(user.id);
    } catch (error) {
      console.error("Error finding guru by NIP:", error);
      throw error;
    }
  }

  // Find guru by mapel (subject) - DIPERBAIKI UNTUK MENGAMBIL NAMA DARI USERS
  async findByMapel(mapel) {
    try {
      // console.log("=== FIND GURU BY MAPEL DEBUG ===");
      // console.log("Finding guru by mapel:", mapel);
      
      if (!mapel) {
        // console.log("Mapel is undefined or null");
        return [];
      }
      
      // Coba dengan array-contains terlebih dahulu
      let guruList = await queryDocuments(this.collectionName, [
        { field: "mapel", operator: "array-contains", value: mapel }
      ]);
      
      // console.log("Query result with array-contains:", guruList);
      
      // Jika tidak ada hasil, coba dengan operator ==
      if (guruList.length === 0) {
        // console.log("Trying with == operator instead of array-contains");
        guruList = await queryDocuments(this.collectionName, [
          { field: "mapel", operator: "==", value: mapel }
        ]);
        
        // console.log("Query result with ==:", guruList);
      }
      
      // Jika masih tidak ada hasil, coba query semua dan filter manual
      if (guruList.length === 0) {
        // console.log("Trying manual filtering");
        const allGurus = await getAllDocuments(this.collectionName);
        // console.log("All gurus:", allGurus);
        
        guruList = allGurus.filter(guru => {
          if (Array.isArray(guru.mapel)) {
            return guru.mapel.includes(mapel);
          } else if (typeof guru.mapel === 'string') {
            return guru.mapel === mapel;
          }
          return false;
        });
        
        // console.log("Filtered guru list:", guruList);
      }
      
      // TAMBAHKAN NAMA, EMAIL, NIP USER KE SETIAP GURU
      const gurusWithUser = await Promise.all(
        guruList.map(async (guru) => {
          if (guru.userId) {
            try {
              const user = await this.userModel.findById(guru.userId);
              if (user) {
                // Gabungkan data user (nama, email, nip) ke data guru
                return {
                  ...guru,
                  nama: user.nama,
                  email: user.email,
                  nip: user.nip
                };
              }
            } catch (error) {
              console.error(`Error fetching user for userId ${guru.userId}:`, error);
            }
          }
          // Kembalikan guru asli dengan data default jika tidak ditemukan
          return {
            ...guru,
            nama: 'Nama tidak tersedia',
            email: 'Email tidak tersedia',
            nip: 'NIP tidak tersedia'
          };
        })
      );
      
      // console.log("Final guru list with user data:", gurusWithUser);
      return gurusWithUser; // Return array karena bisa ada lebih dari satu guru untuk satu mapel
    } catch (error) {
      console.error("Error finding guru by mapel:", error);
      throw error;
    }
  }

  // Update guru
  async update(id, data) {
    try {
      // console.log("=== UPDATE GURU DEBUG ===");
      // console.log("Updating guru with ID:", id, "and data:", data);
      const updatedGuru = await updateDocument(this.collectionName, id, data);
      // console.log("Guru updated successfully:", updatedGuru);
      return updatedGuru;
    } catch (error) {
      console.error("Error updating guru:", error);
      throw error;
    }
  }

  // Delete guru
  async delete(id) {
    try {
      // console.log("=== DELETE GURU DEBUG ===");
      // console.log("Deleting guru with ID:", id);
      await deleteDocument(this.collectionName, id);
      // console.log("Guru deleted successfully");
      return true;
    } catch (error) {
      console.error("Error deleting guru:", error);
      throw error;
    }
  }
}

module.exports = Guru;
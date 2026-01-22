// src/services/peminjaman-service.js
const { 
  getAllDocuments, 
  queryDocuments, 
  getDocumentById 
} = require("../utils/firestore");

class PeminjamanService {
  constructor() {
    this.peminjamanCollectionName = "peminjaman";
    this.userCollectionName = "users";
    this.alatCollectionName = "alat";
  }

  /**
   * Hitung peminjaman guru di rentang waktu tertentu
   * @param {string} guruId - ID guru
   * @param {string} startDate - Tanggal mulai (ISO string)
   * @returns {Promise<number>} - Jumlah peminjaman
   */
  async countPeminjamanByGuru(guruId, startDate) {
    try {
      console.log(`Counting peminjaman for guru ${guruId} since ${startDate}`);
      
      // Validasi input
      if (!guruId || !startDate) {
        throw new Error("guruId and startDate are required");
      }
      
      // Pastikan startDate adalah objek Date yang valid
      const startDateObj = new Date(startDate);
      if (isNaN(startDateObj.getTime())) {
        throw new Error("Invalid startDate format");
      }
      
      const peminjamanList = await queryDocuments(this.peminjamanCollectionName, [
        { field: "guruId", operator: "==", value: guruId },
        { field: "tanggalPeminjaman", operator: ">=", value: startDateObj.toISOString() }
      ]);
      
      console.log(`Found ${peminjamanList.length} peminjaman for guru ${guruId}`);
      return peminjamanList.length;
    } catch (error) {
      console.error("Error counting peminjaman by guru:", error);
      throw error;
    }
  }

  /**
   * Hitung peminjaman per kelas
   * @returns {Promise<Object>} - Objek dengan kelas sebagai kunci dan jumlah peminjaman sebagai nilai
   */
  async countPeminjamanByKelas() {
    try {
      console.log("Counting peminjaman per kelas");
      
      // Ambil semua peminjaman dan user secara paralel
      const [peminjamanList, userList] = await Promise.all([
        getAllDocuments(this.peminjamanCollectionName),
        getAllDocuments(this.userCollectionName)
      ]);
      
      // Buat map user ID -> kelas
      const userKelasMap = {};
      userList.forEach(user => {
        if (user.kelas) {
          userKelasMap[user.id] = user.kelas;
        }
      });
      
      // Hitung peminjaman per kelas
      const kelasMap = {};
      peminjamanList.forEach(peminjaman => {
        const kelas = userKelasMap[peminjaman.userId];
        if (kelas) {
          kelasMap[kelas] = (kelasMap[kelas] || 0) + 1;
        }
      });
      
      console.log("Peminjaman per kelas:", kelasMap);
      return kelasMap;
    } catch (error) {
      console.error("Error counting peminjaman per kelas:", error);
      throw error;
    }
  }

  /**
   * Total pemakaian alat (berapa kali alat dipinjam)
   * @returns {Promise<Object>} - Objek dengan ID alat sebagai kunci dan jumlah pemakaian sebagai nilai
   */
  async countPemakaianAlat() {
    try {
      console.log("Counting pemakaian alat");
      
      // Ambil semua peminjaman
      const peminjamanList = await getAllDocuments(this.peminjamanCollectionName);
      
      // Hitung pemakaian per alat
      const alatMap = {};
      peminjamanList.forEach(peminjaman => {
        if (peminjaman.alatId) {
          alatMap[peminjaman.alatId] = (alatMap[peminjaman.alatId] || 0) + 1;
        }
      });
      
      console.log("Pemakaian per alat:", alatMap);
      return alatMap;
    } catch (error) {
      console.error("Error counting pemakaian alat:", error);
      throw error;
    }
  }

  /**
   * Dapatkan riwayat peminjaman untuk alat tertentu
   * @param {string} alatId - ID alat
   * @returns {Promise<Array>} - Array riwayat peminjaman dengan detail user
   */
  async getRiwayatPeminjamanByAlat(alatId) {
    try {
      console.log(`Getting riwayat peminjaman for alat ${alatId}`);
      
      const peminjamanList = await queryDocuments(this.peminjamanCollectionName, [
        { field: "alatId", operator: "==", value: alatId }
      ]);
      
      // Urutkan berdasarkan tanggal peminjaman (terbaru dulu)
      const sortedPeminjaman = peminjamanList.sort((a, b) => 
        new Date(b.tanggalPeminjaman) - new Date(a.tanggalPeminjaman)
      );
      
      // Ambil hanya 5 riwayat terbaru
      const riwayatTerbaru = sortedPeminjaman.slice(0, 5);
      
      // Enrich data dengan detail user
      const enrichedRiwayat = await Promise.all(
        riwayatTerbaru.map(async (peminjaman) => {
          const user = await this.getUserDetails(peminjaman.userId);
          return {
            ...peminjaman,
            user: user ? { 
              id: user.id, 
              nama: user.nama, 
              kelas: user.kelas 
            } : null
          };
        })
      );
      
      console.log(`Found ${enrichedRiwayat.length} riwayat peminjaman for alat ${alatId}`);
      return enrichedRiwayat;
    } catch (error) {
      console.error("Error getting riwayat peminjaman by alat:", error);
      throw error;
    }
  }

  /**
   * Dapatkan data peminjaman dengan detail user dan alat
   * @returns {Promise<Array>} - Array peminjaman dengan detail lengkap
   */
  async getPeminjamanWithDetails() {
    try {
      console.log("Getting peminjaman with details");
      
      // Ambil semua peminjaman, user, dan alat secara paralel
      const [peminjamanList, userList, alatList] = await Promise.all([
        getAllDocuments(this.peminjamanCollectionName),
        getAllDocuments(this.userCollectionName),
        getAllDocuments(this.alatCollectionName)
      ]);
      
      // Buat map untuk user dan alat
      const userMap = {};
      userList.forEach(user => {
        userMap[user.id] = user;
      });
      
      const alatMap = {};
      alatList.forEach(alat => {
        alatMap[alat.id] = alat;
      });
      
      // Gabungkan data
      const peminjamanWithDetails = peminjamanList.map(peminjaman => {
        const user = userMap[peminjaman.userId];
        const alat = alatMap[peminjaman.alatId];
        const guru = userMap[peminjaman.guruId];
        
        return {
          ...peminjaman,
          user: user ? { 
            id: user.id, 
            nama: user.nama, 
            kelas: user.kelas 
          } : null,
          alat: alat ? { 
            id: alat.id, 
            nama: alat.nama 
          } : null,
          guru: guru ? { 
            id: guru.id, 
            nama: guru.nama 
          } : null
        };
      });
      
      console.log(`Processed ${peminjamanWithDetails.length} peminjaman with details`);
      return peminjamanWithDetails;
    } catch (error) {
      console.error("Error getting peminjaman with details:", error);
      throw error;
    }
  }

  /**
   * Dapatkan peminjaman berdasarkan status dengan detail
   * @param {string} status - Status peminjaman
   * @returns {Promise<Array>} - Array peminjaman dengan detail
   */
  async getPeminjamanByStatus(status) {
    try {
      console.log(`Getting peminjaman by status: ${status}`);
      
      // Validasi status
      const validStatuses = ['pending', 'disetujui', 'ditolak', 'kembali'];
      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
      }
      
      // Ambil peminjaman berdasarkan status
      const peminjamanList = await queryDocuments(this.peminjamanCollectionName, [
        { field: "status", operator: "==", value: status }
      ]);
      
      // Ambil user dan alat secara paralel
      const [userList, alatList] = await Promise.all([
        getAllDocuments(this.userCollectionName),
        getAllDocuments(this.alatCollectionName)
      ]);
      
      // Buat map untuk user dan alat
      const userMap = {};
      userList.forEach(user => {
        userMap[user.id] = user;
      });
      
      const alatMap = {};
      alatList.forEach(alat => {
        alatMap[alat.id] = alat;
      });
      
      // Gabungkan data
      const peminjamanWithDetails = peminjamanList.map(peminjaman => {
        const user = userMap[peminjaman.userId];
        const alat = alatMap[peminjaman.alatId];
        const guru = userMap[peminjaman.guruId];
        
        return {
          ...peminjaman,
          user: user ? { 
            id: user.id, 
            nama: user.nama, 
            kelas: user.kelas 
          } : null,
          alat: alat ? { 
            id: alat.id, 
            nama: alat.nama 
          } : null,
          guru: guru ? { 
            id: guru.id, 
            nama: guru.nama 
          } : null
        };
      });
      
      console.log(`Processed ${peminjamanWithDetails.length} peminjaman with status ${status}`);
      return peminjamanWithDetails;
    } catch (error) {
      console.error(`Error getting peminjaman by status ${status}:`, error);
      throw error;
    }
  }

  /**
   * Dapatkan peminjaman berdasarkan rentang tanggal dengan detail
   * @param {string} startDate - Tanggal mulai (ISO string)
   * @param {string} endDate - Tanggal akhir (ISO string)
   * @returns {Promise<Array>} - Array peminjaman dengan detail
   */
  async getPeminjamanByDateRange(startDate, endDate) {
    try {
      console.log(`Getting peminjaman by date range: ${startDate} to ${endDate}`);
      
      // Validasi tanggal
      const startDateObj = new Date(startDate);
      const endDateObj = new Date(endDate);
      
      if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) {
        throw new Error("Invalid date format");
      }
      
      if (startDateObj > endDateObj) {
        throw new Error("startDate must be before endDate");
      }
      
      // Ambil peminjaman berdasarkan rentang tanggal
      const peminjamanList = await queryDocuments(this.peminjamanCollectionName, [
        { field: "tanggalPeminjaman", operator: ">=", value: startDateObj.toISOString() },
        { field: "tanggalPeminjaman", operator: "<=", value: endDateObj.toISOString() }
      ]);
      
      // Ambil user dan alat secara paralel
      const [userList, alatList] = await Promise.all([
        getAllDocuments(this.userCollectionName),
        getAllDocuments(this.alatCollectionName)
      ]);
      
      // Buat map untuk user dan alat
      const userMap = {};
      userList.forEach(user => {
        userMap[user.id] = user;
      });
      
      const alatMap = {};
      alatList.forEach(alat => {
        alatMap[alat.id] = alat;
      });
      
      // Gabungkan data
      const peminjamanWithDetails = peminjamanList.map(peminjaman => {
        const user = userMap[peminjaman.userId];
        const alat = alatMap[peminjaman.alatId];
        const guru = userMap[peminjaman.guruId];
        
        return {
          ...peminjaman,
          user: user ? { 
            id: user.id, 
            nama: user.nama, 
            kelas: user.kelas 
          } : null,
          alat: alat ? { 
            id: alat.id, 
            nama: alat.nama 
          } : null,
          guru: guru ? { 
            id: guru.id, 
            nama: guru.nama 
          } : null
        };
      });
      
      console.log(`Processed ${peminjamanWithDetails.length} peminjaman in date range`);
      return peminjamanWithDetails;
    } catch (error) {
      console.error("Error getting peminjaman by date range:", error);
      throw error;
    }
  }

  /**
   * Dapatkan detail user berdasarkan ID
   * @param {string} userId - ID user
   * @returns {Promise<Object|null>} - Detail user atau null jika tidak ditemukan
   */
  async getUserDetails(userId) {
    try {
      const user = await getDocumentById(this.userCollectionName, userId);
      return user;
    } catch (error) {
      console.error("Error getting user details:", error);
      return null;
    }
  }

  /**
   * Dapatkan statistik peminjaman untuk dashboard
   * @returns {Promise<Object>} - Objek statistik
   */
  async getPeminjamanStatistics() {
    try {
      console.log("Getting peminjaman statistics");
      
      // Ambil semua data yang dibutuhkan secara paralel
      const [peminjamanList, userList, alatList] = await Promise.all([
        getAllDocuments(this.peminjamanCollectionName),
        getAllDocuments(this.userCollectionName),
        getAllDocuments(this.alatCollectionName)
      ]);
      
      // Hitung statistik status peminjaman
      const statusStats = {};
      peminjamanList.forEach(p => {
        statusStats[p.status] = (statusStats[p.status] || 0) + 1;
      });
      
      // Buat map user ID -> kelas
      const userKelasMap = {};
      userList.forEach(user => {
        if (user.kelas) {
          userKelasMap[user.id] = user.kelas;
        }
      });
      
      // Hitung peminjaman per kelas
      const kelasStats = {};
      peminjamanList.forEach(p => {
        const kelas = userKelasMap[p.userId];
        if (kelas) {
          kelasStats[kelas] = (kelasStats[kelas] || 0) + 1;
        }
      });
      
      // Hitung pemakaian per alat
      const alatStats = {};
      peminjamanList.forEach(p => {
        if (p.alatId) {
          alatStats[p.alatId] = (alatStats[p.alatId] || 0) + 1;
        }
      });
      
      // Ambil detail alat untuk statistik
      const alatDetailStats = {};
      Object.keys(alatStats).forEach(alatId => {
        const alat = alatList.find(a => a.id === alatId);
        if (alat) {
          alatDetailStats[alatId] = {
            nama: alat.nama,
            jumlah: alatStats[alatId]
          };
        }
      });
      
      return {
        status: statusStats,
        kelas: kelasStats,
        alat: alatDetailStats,
        totalPeminjaman: peminjamanList.length
      };
    } catch (error) {
      console.error("Error getting peminjaman statistics:", error);
      throw error;
    }
  }
}

module.exports = PeminjamanService;
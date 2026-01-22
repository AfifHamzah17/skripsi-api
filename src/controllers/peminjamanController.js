// src/controllers/peminjamanController.js
const Peminjaman = require("../models/peminjaman");
const Alat = require("../models/alat");
const Guru = require("../models/guru");
const User = require("../models/user");
const PeminjamanService = require("../services/peminjaman-service");
const responseHandler = require("../utils/response-handler");

// Instansiasi model di luar class agar tidak dibuat ulang setiap kali request
const peminjamanModel = new Peminjaman();
const alatModel = new Alat();
const guruModel = new Guru();
const userModel = new User();

class PeminjamanController {
  // Buat peminjaman baru (hanya siswa)
  static async createPeminjaman(req, res) {
    try {
      const { alatId, jumlah, mapel } = req.body;
      const userId = req.user.id;

      if (!alatId || typeof jumlah !== "number" || jumlah <= 0 || !mapel) {
        return responseHandler.error(res, 400, "Field alatId, jumlah (positif), dan mapel wajib diisi");
      }

      // Cek alat ada dan stok cukup
      const alat = await alatModel.findById(alatId);
      if (!alat) {
        return responseHandler.error(res, 404, "Alat tidak ditemukan");
      }
      
      if (alat.stok < jumlah) {
        return responseHandler.error(res, 400, "Stok alat tidak cukup");
      }

      // Cek guru ada untuk mapel tersebut
      const gurus = await guruModel.findByMapel(mapel);
      if (!gurus || gurus.length === 0) {
        return responseHandler.error(res, 404, `Guru untuk mapel ${mapel} tidak ditemukan`);
      }
      
      // Jika ada lebih dari satu guru, pilih guru pertama
      const selectedGuru = gurus[0];
      
      // Buat peminjaman baru
      const pinjam = await peminjamanModel.create({ 
        userId, 
        alatId, 
        jumlah, 
        mapel,
        guruId: selectedGuru.id,
        tanggalPeminjaman: new Date().toISOString(),
        status: "pending"
      });

      return responseHandler.success(res, 201, {
        message: "Peminjaman berhasil diajukan",
        result: pinjam,
      });
    } catch (error) {
      console.error("Error creating peminjaman:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Lihat semua peminjaman (hanya petugas) - SUDAH DIPERBAIKI
  static async getAllPeminjaman(req, res) {
    try {
      const pinjamList = await peminjamanModel.findAll();
      
      // Ambil data user dan alat untuk setiap peminjaman
      const peminjamanWithDetails = await Promise.all(
        pinjamList.map(async (peminjaman) => {
          // Ambil data user berdasarkan userId
          const user = await userModel.findById(peminjaman.userId);
          
          // Ambil data alat berdasarkan alatId
          const alat = await alatModel.findById(peminjaman.alatId);
          
          // Kembalikan objek peminjaman yang sudah diperkaya dengan data user dan alat
          return {
            ...peminjaman,
            user: user ? { 
              id: user.id, 
              nama: user.nama, 
              email: user.email,
              kelas: user.kelas
            } : null, 
            alat: alat ? { 
              id: alat.id, 
              nama: alat.nama,
              kondisi: alat.kondisi
            } : null 
          };
        })
      );
      
      return responseHandler.success(res, 200, { result: peminjamanWithDetails });
    } catch (error) {
      console.error("Error getting all peminjaman:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Lihat peminjaman user sendiri (siswa)
  static async getMyPeminjaman(req, res) {
    try {
      const userId = req.user.id;
      const pinjamList = await peminjamanModel.findByUserId(userId);
      return responseHandler.success(res, 200, { result: pinjamList });
    } catch (error) {
      console.error("Error getting my peminjaman:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Lihat peminjaman berdasarkan guru (guru)
  static async getPeminjamanByGuru(req, res) {
    try {
      const guruId = req.user.id; // Asumsi ID user adalah ID guru
      const pinjamList = await peminjamanModel.findByGuruId(guruId);
      return responseHandler.success(res, 200, { result: pinjamList });
    } catch (error) {
      console.error("Error getting peminjaman by guru:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Update status peminjaman (hanya petugas)
  static async updateStatusPeminjaman(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!["disetujui", "ditolak"].includes(status)) {
        return responseHandler.error(res, 400, "Status harus 'disetujui' atau 'ditolak'");
      }

      const pinjam = await peminjamanModel.findById(id);
      if (!pinjam) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }
      
      if (pinjam.status !== "pending") {
        return responseHandler.error(res, 400, "Hanya peminjaman dengan status pending yang dapat diubah");
      }

      // Update status
      await peminjamanModel.updateStatus(id, status);
      
      // Jika disetujui, kurangi stok alat
      if (status === "disetujui") {
        await alatModel.updateStok(pinjam.alatId, -pinjam.jumlah);
      }

      return responseHandler.success(res, 200, { 
        message: `Peminjaman berhasil ${status === "disetujui" ? "disetujui" : "ditolak"}` 
      });
    } catch (error) {
      console.error("Error updating peminjaman status:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Update status pengembalian alat (hanya petugas)
  static async returnAlat(req, res) {
    try {
      const pinjamId = req.params.id;
      const pinjam = await peminjamanModel.findById(pinjamId);
      
      if (!pinjam) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }
      
      if (pinjam.status === "kembali") {
        return responseHandler.error(res, 400, "Alat sudah dikembalikan");
      }
      
      if (pinjam.status !== "disetujui") {
        return responseHandler.error(res, 400, "Hanya peminjaman yang disetujui yang dapat dikembalikan");
      }

      // Update status jadi kembali dan tanggal pengembalian sekarang
      await peminjamanModel.updateStatus(pinjamId, "kembali", new Date().toISOString());

      // Tambah stok alat kembali
      await alatModel.updateStok(pinjam.alatId, pinjam.jumlah);

      return responseHandler.success(res, 200, { message: "Pengembalian alat berhasil diproses" });
    } catch (error) {
      console.error("Error returning alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Update status pengembalian alat dengan kondisi (hanya petugas)
  static async returnAlatWithCondition(req, res) {
    try {
      const pinjamId = req.params.id;
      const { condition } = req.body; // Ambil kondisi dari body request
      
      if (!condition) {
        return responseHandler.error(res, 400, "Kondisi pengembalian harus diisi");
      }
      
      const pinjam = await peminjamanModel.findById(pinjamId);
      
      if (!pinjam) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }
      
      if (pinjam.status === "kembali") {
        return responseHandler.error(res, 400, "Alat sudah dikembalikan");
      }
      
      if (pinjam.status !== "disetujui") {
        return responseHandler.error(res, 400, "Hanya peminjaman yang disetujui yang dapat dikembalikan");
      }

      // Gunakan fungsi model yang sudah ada
      await peminjamanModel.returnPeminjamanWithCondition(pinjamId, condition);

      // Tambah stok alat kembali
      await alatModel.updateStok(pinjam.alatId, pinjam.jumlah);

      return responseHandler.success(res, 200, { message: "Pengembalian alat berhasil diproses" });
    } catch (error) {
      console.error("Error returning alat with condition:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk laporan (hanya petugas)
  static async getLaporanGuru(req, res) {
    try {
      const { startDate } = req.query;
      
      if (!startDate) {
        return responseHandler.error(res, 400, "Parameter startDate diperlukan");
      }
      
      const gurus = await userModel.findByRole("guru");
      const laporan = [];
      
      for (const guru of gurus) {
        const peminjamanService = new PeminjamanService();
        const count = await peminjamanService.countPeminjamanByGuru(guru.id, startDate);
        
        laporan.push({
          id: guru.id,
          nama: guru.nama,
          mapel: guru.mapel,
          jumlahPeminjaman: count
        });
      }
      
      return responseHandler.success(res, 200, { result: laporan });
    } catch (error) {
      console.error("Error getting laporan guru:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk laporan per kelas (hanya petugas)
  static async getLaporanKelas(req, res) {
    try {
      const peminjamanService = new PeminjamanService();
      const kelasMap = await peminjamanService.countPeminjamanByKelas();
      
      return responseHandler.success(res, 200, { result: kelasMap });
    } catch (error) {
      console.error("Error getting laporan kelas:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk laporan pemakaian alat (hanya petugas)
  static async getLaporanAlat(req, res) {
    try {
      const peminjamanService = new PeminjamanService();
      const alatMap = await peminjamanService.countPemakaianAlat();
      
      // Ambil detail alat untuk setiap alat
      const alatDetails = {};
      for (const [alatId, count] of Object.entries(alatMap)) {
        const alat = await alatModel.findById(alatId);
        if (alat) {
          alatDetails[alatId] = {
            nama: alat.nama,
            jumlah: count
          };
        }
      }
      
      return responseHandler.success(res, 200, { result: alatDetails });
    } catch (error) {
      console.error("Error getting laporan alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk mendapatkan detail peminjaman berdasarkan ID
  static async getPeminjamanById(req, res) {
    try {
      const { id } = req.params;
      const peminjaman = await peminjamanModel.findById(id);
      
      if (!peminjaman) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }

      // Cek otorisasi
      if (req.user.role === "siswa" && peminjaman.userId !== req.user.id) {
        return responseHandler.error(res, 403, "Akses ditolak");
      }
      
      if (req.user.role === "guru" && peminjaman.guruId !== req.user.id) {
        return responseHandler.error(res, 403, "Akses ditolak");
      }

      // Ambil detail alat
      const alat = await alatModel.findById(peminjaman.alatId);
      
      // Ambil detail guru
      const guru = await guruModel.findById(peminjaman.guruId);

      return responseHandler.success(res, 200, {
        message: "Berhasil mengambil detail peminjaman",
        result: {
          ...peminjaman,
          alat: alat ? { id: alat.id, nama: alat.nama, kondisi: alat.kondisi } : null,
          guru: guru ? { id: guru.id, nama: guru.nama, mapel: guru.mapel } : null
        }
      });
    } catch (error) {
      console.error("Error getting peminjaman by ID:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk membatalkan peminjaman (siswa dan petugas)
  static async cancelPeminjaman(req, res) {
    try {
      const { id } = req.params;
      const peminjaman = await peminjamanModel.findById(id);
      
      if (!peminjaman) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }
      
      if (peminjaman.status !== "pending") {
        return responseHandler.error(res, 400, "Hanya peminjaman dengan status pending yang dapat dibatalkan");
      }

      // Cek otorisasi
      if (req.user.role === "siswa" && peminjaman.userId !== req.user.id) {
        return responseHandler.error(res, 403, "Akses ditolak");
      }

      await peminjamanModel.updateStatus(id, "dibatalkan");

      return responseHandler.success(res, 200, { message: "Peminjaman berhasil dibatalkan" });
    } catch (error) {
      console.error("Error cancelling peminjaman:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk mengedit peminjaman (siswa dan petugas)
  static async editPeminjaman(req, res) {
    try {
      const { id } = req.params;
      const { jumlah, mapel } = req.body;
      
      const peminjaman = await peminjamanModel.findById(id);
      
      if (!peminjaman) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }
      
      // Cek otorisasi
      if (req.user.role === "siswa" && peminjaman.userId !== req.user.id) {
        return responseHandler.error(res, 403, "Akses ditolak");
      }

      // Validasi input
      if (jumlah && (typeof jumlah !== "number" || jumlah <= 0)) {
        return responseHandler.error(res, 400, "Jumlah harus berupa angka positif");
      }

      // Update peminjaman
      const updateData = {};
      if (jumlah) updateData.jumlah = jumlah;
      if (mapel) updateData.mapel = mapel;

      const updatedPeminjaman = await peminjamanModel.update(id, updateData);

      return responseHandler.success(res, 200, {
        message: "Peminjaman berhasil diperbarui",
        result: updatedPeminjaman
      });
    } catch (error) {
      console.error("Error editing peminjaman:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Endpoint untuk menghapus peminjaman (hanya petugas)
  static async deletePeminjaman(req, res) {
    try {
      const { id } = req.params;
      const peminjaman = await peminjamanModel.findById(id);
      
      if (!peminjaman) {
        return responseHandler.error(res, 404, "Peminjaman tidak ditemukan");
      }

      // Cek otorisasi
      if (req.user.role !== "petugas") {
        return responseHandler.error(res, 403, "Akses ditolak");
      }

      // Hapus peminjaman
      await peminjamanModel.delete(id);

      return responseHandler.success(res, 200, { message: "Peminjaman berhasil dihapus" });
    } catch (error) {
      console.error("Error deleting peminjaman:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // CATATAN: Fungsi ini seharusnya ada di alatController.js, bukan di sini
  // Saya membiarkannya di sini karena Anda memasukkannya di sini
  static async getAlatDetail(req, res) {
    try {
      const { id } = req.params;
      
      // Dapatkan detail alat
      const alat = await alatModel.findById(id);
      if (!alat) {
        return responseHandler.error(res, 404, "Alat tidak ditemukan");
      }
      
      // Dapatkan riwayat peminjaman untuk alat ini
      const peminjamanService = new PeminjamanService();
      const riwayatPeminjaman = await peminjamanService.getRiwayatPeminjamanByAlat(id);
      
      return responseHandler.success(res, 200, {
        message: "Berhasil mengambil detail alat",
        result: {
          ...alat,
          riwayatPeminjaman
        }
      });
    } catch (error) {
      console.error("Error getting alat detail:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }
}

module.exports = PeminjamanController;
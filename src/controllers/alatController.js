// src/controllers/alatController.js
const Alat = require("../models/alat");
const PeminjamanService = require("../services/peminjaman-service");
const responseHandler = require("../utils/response-handler");

// Instansiasi model di luar class agar tidak dibuat ulang setiap kali request
const alatModel = new Alat();

class AlatController {
  // Lihat semua alat (hanya petugas)
  static async getAllAlat(req, res) {
    try {
      const alatList = await alatModel.findAll();
      return responseHandler.success(res, 200, { result: alatList });
    } catch (error) {
      console.error("Error getting all alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Buat alat baru (hanya petugas)
  static async createAlat(req, res) {
    try {
      const { nama, stok, kondisi } = req.body;

      if (!nama || typeof stok !== "number" || stok <= 0 || !kondisi) {
        return responseHandler.error(res, 400, "Field nama, stok (positif), dan kondisi wajib diisi");
      }

      // Buat alat baru
      const alat = await alatModel.create({ 
        nama, 
        stok, 
        kondisi
      });

      return responseHandler.success(res, 201, {
        message: "Alat berhasil ditambahkan",
        result: alat,
      });
    } catch (error) {
      console.error("Error creating alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Lihat detail alat berdasarkan ID
  static async getAlatById(req, res) {
    try {
      const { id } = req.params;
      const alat = await alatModel.findById(id);
      
      if (!alat) {
        return responseHandler.error(res, 404, "Alat tidak ditemukan");
      }

      return responseHandler.success(res, 200, {
        message: "Berhasil mengambil detail alat",
        result: alat
      });
    } catch (error) {
      console.error("Error getting alat by ID:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Lihat detail alat dengan riwayat peminjaman (hanya petugas)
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

  // Update alat (hanya petugas)
  static async updateAlat(req, res) {
    try {
      const { id } = req.params;
      const { nama, stok, kondisi } = req.body;
      
      const alat = await alatModel.findById(id);
      if (!alat) {
        return responseHandler.error(res, 404, "Alat tidak ditemukan");
      }
      
      // Update alat
      const updateData = {};
      if (nama) updateData.nama = nama;
      if (typeof stok === "number" && stok >= 0) updateData.stok = stok;
      if (kondisi) updateData.kondisi = kondisi;

      const updatedAlat = await alatModel.update(id, updateData);

      return responseHandler.success(res, 200, {
        message: "Alat berhasil diperbarui",
        result: updatedAlat
      });
    } catch (error) {
      console.error("Error updating alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  // Hapus alat (hanya petugas)
  static async deleteAlat(req, res) {
    try {
      const { id } = req.params;
      const alat = await alatModel.findById(id);
      
      if (!alat) {
        return responseHandler.error(res, 404, "Alat tidak ditemukan");
      }

      // Hapus alat
      await alatModel.delete(id);

      return responseHandler.success(res, 200, { message: "Alat berhasil dihapus" });
    } catch (error) {
      console.error("Error deleting alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }
}

module.exports = AlatController;
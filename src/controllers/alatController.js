const Alat = require("../models/alat");
const PeminjamanService = require("../services/peminjaman-service");
const responseHandler = require("../utils/response-handler");
const alatModel = new Alat();

class AlatController {
  static async getAllAlat(req, res) {
    try {
      const { search, category, status } = req.query;
      let alatList;
      if (search) alatList = await alatModel.search(search);
      else if (category) alatList = await alatModel.filterByCategory(category);
      else if (status) alatList = await alatModel.getByStockStatus(status);
      else alatList = await alatModel.findAll();
      return responseHandler.success(res, 200, { result: alatList });
    } catch (error) {
      console.error("Error getting all alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async createAlat(req, res) {
    try {
      const { nama, merek, stok, kategori, deskripsi } = req.body;
      if (!nama || !merek || stok === undefined) return responseHandler.error(res, 400, "Field nama, merek, dan stok wajib diisi");
      let gambarUrl = null;
      if (req.file) {
        const safeName = req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
        gambarUrl = await alatModel.uploadImage(req.file, `alat-${Date.now()}-${safeName}`); // Otomatis subfolder /alat
      }
      const createdAlat = await alatModel.create({ nama, merek, stok: parseInt(stok), kategori, deskripsi, gambar: gambarUrl });
      return responseHandler.success(res, 201, { message: "Alat berhasil ditambahkan", result: createdAlat });
    } catch (error) {
      console.error("Error creating alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async getAlatById(req, res) {
    try {
      const alat = await alatModel.findById(req.params.id);
      if (!alat) return responseHandler.error(res, 404, "Alat tidak ditemukan");
      return responseHandler.success(res, 200, { message: "Berhasil mengambil detail alat", result: alat });
    } catch (error) {
      console.error("Error getting alat by ID:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async getAlatDetail(req, res) {
    try {
      const alat = await alatModel.findById(req.params.id);
      if (!alat) return responseHandler.error(res, 404, "Alat tidak ditemukan");
      const riwayatPeminjaman = await new PeminjamanService().getRiwayatByAlat(req.params.id);
      return responseHandler.success(res, 200, { message: "Berhasil mengambil detail alat", result: { ...alat, riwayatPeminjaman } });
    } catch (error) {
      console.error("Error getting alat detail:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async updateAlat(req, res) {
    try {
      const { id } = req.params;
      const { nama, merek, stok, kategori, deskripsi, removeImage } = req.body;
      const alat = await alatModel.findById(id);
      if (!alat) return responseHandler.error(res, 404, "Alat tidak ditemukan");

      const updateData = {};
      if (nama) updateData.nama = nama;
      if (merek) updateData.merek = merek;
      if (stok !== undefined && stok !== null && stok !== '') updateData.stok = parseInt(stok);
      if (kategori) updateData.kategori = kategori;
      if (deskripsi !== undefined) updateData.deskripsi = deskripsi;

      if (req.file) {
        // Anti-orphan: Hapus gambar lama dari GCS sebelum upload baru
        if (alat.gambar) await alatModel.deleteImage(alat.gambar);
        const safeName = req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
        updateData.gambar = await alatModel.uploadImage(req.file, `alat-${id}-${Date.now()}-${safeName}`); // Subfolder /alat
      } else if (removeImage === true || removeImage === 'true' || removeImage === 1) {
        // Anti-orphan: Hapus gambar dari GCS jika user centang hapus
        if (alat.gambar) await alatModel.deleteImage(alat.gambar);
        updateData.gambar = null;
      }

      const updatedAlat = await alatModel.update(id, updateData);
      return responseHandler.success(res, 200, { message: "Alat berhasil diperbarui", result: updatedAlat });
    } catch (error) {
      console.error("Error updating alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async deleteAlat(req, res) {
    try {
      const alat = await alatModel.findById(req.params.id);
      if (!alat) return responseHandler.error(res, 404, "Alat tidak ditemukan");
      // Anti-orphan: Model alat.delete() sudah otomatis hapus gambar dari GCS
      await alatModel.delete(req.params.id);
      return responseHandler.success(res, 200, { message: "Alat berhasil dihapus" });
    } catch (error) {
      console.error("Error deleting alat:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }

  static async getAlatStatistics(req, res) {
    try {
      const statistics = await alatModel.getStatistics();
      return responseHandler.success(res, 200, { message: "Berhasil mengambil statistik alat", result: statistics });
    } catch (error) {
      console.error("Error getting alat statistics:", error);
      return responseHandler.error(res, 500, error.message || "Internal server error");
    }
  }
}

module.exports = AlatController;
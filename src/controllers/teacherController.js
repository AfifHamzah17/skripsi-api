// src/controllers/teacherController.js
const Guru = require("../models/guru");
const responseHandler = require("../utils/response-handler");

// Buat instance dari model Guru
const guruModel = new Guru();

class TeacherController {
  // Endpoint untuk mengecek apakah guru sudah memiliki mapel
  static async checkTeacherMapel(req, res) {
    try {
      const { id } = req.user;
      //console.log("=== CHECK TEACHER MAPEL DEBUG ===");
      //console.log("User object from request:", req.user);
      //console.log("User ID extracted:", id);
      
      // Validasi ID user
      if (!id) {
        //console.log("ERROR: User ID is undefined or null");
        return responseHandler.error(res, 400, "User ID is required");
      }
      
      // Cari guru berdasarkan user ID
      //console.log("Searching for guru with user ID:", id);
      const guru = await guruModel.findByUserId(id);
      //console.log("Guru found:", guru);
      
      if (!guru || !guru.mapel || guru.mapel.length === 0) {
        //console.log("Guru has no mapel or mapel array is empty");
        return responseHandler.success(res, 200, { hasMapel: false });
      }
      
      //console.log("Guru has mapel:", guru.mapel);
      return responseHandler.success(res, 200, { 
        hasMapel: true, 
        mapel: guru.mapel 
      });
    } catch (error) {
      console.error("Error checking teacher mapel:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  // Endpoint untuk menyimpan pilihan mapel guru
  static async saveTeacherMapel(req, res) {
    try {
      const { id } = req.user;
      const { mapel } = req.body;
      //console.log("=== SAVE TEACHER MAPEL DEBUG ===");
      //console.log("User object from request:", req.user);
      //console.log("User ID extracted:", id);
      //console.log("Mapel from request body:", mapel);
      
      // Validasi ID user
      if (!id) {
        //console.log("ERROR: User ID is undefined or null");
        return responseHandler.error(res, 400, "User ID is required");
      }
      
      if (!mapel || !Array.isArray(mapel) || mapel.length === 0) {
        //console.log("ERROR: Invalid mapel data");
        return responseHandler.error(res, 400, "Mapel harus dipilih minimal satu");
      }
      
      // Cari guru berdasarkan user ID
      //console.log("Searching for existing guru with user ID:", id);
      let guru = await guruModel.findByUserId(id);
      //console.log("Existing guru:", guru);
      
      if (!guru) {
        // Buat baru jika belum ada
        const newGuru = {
          userId: id,
          mapel,
          createdAt: new Date().toISOString()
        };
        //console.log("Creating new guru:", newGuru);
        guru = await guruModel.create(newGuru);
      } else {
        // Update jika sudah ada
        //console.log("Updating existing guru with mapel:", mapel);
        await guruModel.update(guru.id, { 
          mapel,
          updatedAt: new Date().toISOString()
        });
      }
      
      //console.log("Mapel saved successfully");
      return responseHandler.success(res, 200, { 
        message: "Mapel berhasil disimpan", 
        mapel 
      });
    } catch (error) {
      console.error("Error saving teacher mapel:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  // CRUD Operations untuk Guru
  static async getAllTeachers(req, res) {
    try {
      //console.log("=== GET ALL TEACHERS DEBUG ===");
      //console.log("Request received at:", new Date().toISOString());
      //console.log("User from request:", req.user);
      //console.log("User role:", req.user?.role);
      
      const teachers = await guruModel.findAll();
      //console.log("Teachers found:", teachers.length);
      
      return responseHandler.success(res, 200, {
        message: "Berhasil mengambil data guru",
        result: teachers,
      });
    } catch (error) {
      console.error("Error getting all teachers:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  static async getTeacherById(req, res) {
    try {
      const { id } = req.params;
      const teacher = await guruModel.findById(id);

      if (!teacher) {
        return responseHandler.error(res, 404, "Guru tidak ditemukan");
      }

      return responseHandler.success(res, 200, {
        message: "Berhasil mengambil data guru",
        result: teacher,
      });
    } catch (error) {
      console.error("Error getting teacher by ID:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  static async getTeacherByUserId(req, res) {
    try {
      const { userId } = req.params;
      
      if (!userId) {
        return responseHandler.error(res, 400, "User ID is required");
      }
      
      const guru = await guruModel.findByUserId(userId);
      
      if (!guru) {
        return responseHandler.error(res, 404, "Guru tidak ditemukan");
      }
      
      return responseHandler.success(res, 200, {
        message: "Berhasil mengambil data guru",
        result: guru,
      });
    } catch (error) {
      console.error("Error getting teacher by user ID:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  // Endpoint untuk mendapatkan guru berdasarkan mapel
  static async getGuruByMapel(req, res) {
    try {
      const { mapel } = req.params;
      
      if (!mapel) {
        return responseHandler.error(res, 400, "Mapel is required");
      }
      
      const gurus = await guruModel.findByMapel(mapel);
      
      return responseHandler.success(res, 200, {
        message: "Berhasil mendapatkan data guru",
        result: gurus
      });
    } catch (error) {
      console.error("Error getting guru by mapel:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  static async createTeacher(req, res) {
    try {
      const { nip, nama, email, mapel } = req.body;

      // Validasi input
      if (!nip || !nama || !email || !mapel) {
        return responseHandler.error(res, 400, "Field nip, nama, email, dan mapel wajib diisi");
      }

      // Cek apakah NIP sudah terdaftar
      const existingGuru = await guruModel.findByNip(nip);
      if (existingGuru) {
        return responseHandler.error(res, 400, "NIP sudah terdaftar");
      }

      // Buat guru baru
      const guruData = {
        nip,
        nama,
        email,
        mapel,
        createdAt: new Date().toISOString(),
      };

      const guru = await guruModel.create(guruData);

      return responseHandler.success(res, 201, {
        message: "Guru berhasil ditambahkan",
        result: guru,
      });
    } catch (error) {
      console.error("Error creating teacher:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  // Di src/controllers/teacherController.js, tambahkan fungsi ini:
static async updateTeacherMapel(req, res) {
  try {
    const { userId } = req.params;
    const { mapel } = req.body;
    
    if (!userId || !mapel) {
      return res.status(400).json({
        error: true,
        message: "Field userId dan mapel wajib diisi"
      });
    }
    
    const teacherModel = new Teacher();
    const teacher = await teacherModel.findByUserId(userId);
    
    if (!teacher) {
      return res.status(404).json({
        error: true,
        message: "Data guru tidak ditemukan"
      });
    }
    
    // Update hanya field mapel
    const updatedTeacher = await teacherModel.update(teacher.id, { 
      mapel: mapel,
      updatedAt: new Date().toISOString()
    });
    
    return res.status(200).json({
      error: false,
      message: "Mapel guru berhasil diperbarui",
      teacher: updatedTeacher
    });
  } catch (error) {
    console.error('Error updating teacher mapel:', error);
    return res.status(500).json({ 
      error: true, 
      message: "Internal server error" 
    });
  }
}

  static async updateTeacher(req, res) {
    try {
      const { id } = req.params;
      const { nip, nama, email, mapel } = req.body;

      // Cek guru ada
      const teacher = await guruModel.findById(id);
      if (!teacher) {
        return responseHandler.error(res, 404, "Guru tidak ditemukan");
      }

      // Jika NIP diubah, cek apakah NIP sudah terdaftar
      if (nip && nip !== teacher.nip) {
        const existingGuru = await guruModel.findByNip(nip);
        if (existingGuru) {
          return responseHandler.error(res, 400, "NIP sudah terdaftar");
        }
      }

      // Siapkan data update
      const updateData = {};
      if (nip) updateData.nip = nip;
      if (nama) updateData.nama = nama;
      if (email) updateData.email = email;
      if (mapel) updateData.mapel = mapel;
      updateData.updatedAt = new Date().toISOString();

      // Update guru
      const updatedTeacher = await guruModel.update(id, updateData);

      return responseHandler.success(res, 200, {
        message: "Data guru berhasil diperbarui",
        result: updatedTeacher,
      });
    } catch (error) {
      console.error("Error updating teacher:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }

  static async deleteTeacher(req, res) {
    try {
      const { id } = req.params;

      // Cek guru ada
      const teacher = await guruModel.findById(id);
      if (!teacher) {
        return responseHandler.error(res, 404, "Guru tidak ditemukan");
      }

      // Hapus guru
      await guruModel.delete(id);

      return responseHandler.success(res, 200, {
        message: "Guru berhasil dihapus",
      });
    } catch (error) {
      console.error("Error deleting teacher:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }
}

module.exports = TeacherController;
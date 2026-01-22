const jwt = require("jsonwebtoken");
const User = require("../models/user");
const responseHandler = require("../utils/response-handler");

class AuthController {
  static async login(req, res) {
    try {
      const { email, password } = req.body;
      
      // Validasi input
      if (!email || !password) {
        return responseHandler.error(res, 400, "Email dan password wajib diisi");
      }
      
      // Cari user berdasarkan email
      const userModel = new User();
      const user = await userModel.findByEmail(email);
      
      if (!user) {
        return responseHandler.error(res, 401, "Email atau password salah");
      }
      
      // Verifikasi password
      const isPasswordValid = await userModel.verifyPassword(password, user.password);
      
      if (!isPasswordValid) {
        return responseHandler.error(res, 401, "Email atau password salah");
      }
      
      // Buat token dengan data user lengkap - Gunakan field 'id' untuk konsistensi
      const token = jwt.sign(
        { 
          id: user.id, // Gunakan 'id' untuk konsistensi
          email: user.email,
          role: user.role 
        },
        process.env.JWT_SECRET || "your-secret-key",
        { expiresIn: "24h" }
      );
      
      return responseHandler.success(res, 200, {
        message: "Login berhasil",
        result: {
          token,
          user: {
            id: user.id,
            nama: user.nama,
            email: user.email,
            role: user.role
          }
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      return responseHandler.error(res, 500, "Internal server error");
    }
  }
  
  
}

module.exports = AuthController;
// src/middlewares/alat.js
const { checkRole } = require("./auth");

const verifyAlatAccess = (req, res, next) => {
  // Hanya petugas dan admin yang bisa mengakses operasi alat
  return checkRole("petugas", "admin")(req, res, next);
};

module.exports = { verifyAlatAccess };
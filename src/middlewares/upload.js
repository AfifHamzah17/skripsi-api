const multer = require("multer");
const storage = multer.memoryStorage(); 
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB max
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Hanya file gambar yang diperbolehkan"), false);
    }
    cb(null, true);
  },
});

module.exports = upload;
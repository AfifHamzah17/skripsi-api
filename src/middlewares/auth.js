const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: true, message: 'Token tidak tersedia' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: true, message: 'Token tidak valid' });
    }
    
    // Tambah logging untuk debugging
    console.log("Decoded token:", decoded);
    
    // Perbaikan: Cek apakah ada field 'id' atau 'userId'
    const userId = decoded.id || decoded.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        error: true, 
        message: 'Token tidak valid: missing user id' 
      });
    }
    
    // Perbaikan: Simpan userId ke req.user
    req.user = {
      ...decoded,
      id: userId // Pastikan selalu ada field 'id' di req.user
    };
    
    console.log("Processed user object:", req.user);
    next();
  });
};

const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    const userId = req.user?.id;
    
    // Tambah logging untuk debugging
    console.log("=== ROLE DEBUG ===");
    console.log("User ID:", userId);
    console.log("User role:", userRole);
    console.log("Allowed roles:", allowedRoles);
    console.log("Type of allowedRoles:", typeof allowedRoles);
    console.log("Is allowedRoles an array?", Array.isArray(allowedRoles));
    
    // Handle kasus di mana allowedRoles adalah array yang berisi array
    let rolesToCheck = allowedRoles;
    if (allowedRoles.length === 1 && Array.isArray(allowedRoles[0])) {
      rolesToCheck = allowedRoles[0];
      console.log("Extracted roles from nested array:", rolesToCheck);
    }
    
    if (!userRole) {
      return res.status(403).json({
        error: true,
        message: "Forbidden: role tidak ditemukan di token",
      });
    }
    
    if (!userId) {
      return res.status(403).json({
        error: true,
        message: "Forbidden: user id tidak ditemukan di token",
      });
    }
    
    // Ubah menjadi case-insensitive
    const normalizedUserRole = userRole.toLowerCase();
    const normalizedAllowedRoles = rolesToCheck.map(role => role.toLowerCase());
    
    console.log("Normalized user role:", normalizedUserRole);
    console.log("Normalized allowed roles:", normalizedAllowedRoles);
    console.log("Final comparison result:", normalizedAllowedRoles.includes(normalizedUserRole));
    
    if (!normalizedAllowedRoles.includes(normalizedUserRole)) {
      return res.status(403).json({
        error: true,
        message: `Forbidden: akses ditolak. Role ${userRole} tidak diizinkan`,
      });
    }
    next();
  };
};

module.exports = { verifyToken, checkRole };
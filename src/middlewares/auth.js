// src/middlewares/auth.js

const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: true, message: 'Token tidak tersedia' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      console.error("JWT verification error:", err);
      return res.status(401).json({ error: true, message: 'Token tidak valid' });
    }
    
    const userId = decoded.userId || decoded.id;
    
    if (!userId) {
      return res.status(401).json({ 
        error: true, 
        message: 'Token tidak valid: missing user id' 
      });
    }
    
    req.user = {
      ...decoded,
      id: userId
    };
    
    next();
  });
};

const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    const userId = req.user?.id;
    
    // console.log("=== ROLE DEBUG ===");
    // console.log("User ID:", userId);
    // console.log("User role:", userRole, "Type:", typeof userRole);
    // console.log("Allowed roles:", allowedRoles);
    // console.log("Allowed roles type:", typeof allowedRoles);
    // console.log("Is allowedRoles array?", Array.isArray(allowedRoles));
    
    // Handle nested array
    let rolesToCheck = allowedRoles;
    if (allowedRoles.length === 1 && Array.isArray(allowedRoles[0])) {
      rolesToCheck = allowedRoles[0];
      // console.log("Extracted roles from nested array:", rolesToCheck);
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
    
    // Normalisasi role ke lowercase dengan aman
    const normalizedUserRole = userRole.toLowerCase();
    const normalizedAllowedRoles = rolesToCheck.map(role => {
      if (typeof role === 'string') {
        return role.toLowerCase();
      }
      console.warn("Invalid role type:", role, "Type:", typeof role);
      return role;
    });
    
    // console.log("Normalized user role:", normalizedUserRole);
    // console.log("Normalized allowed roles:", normalizedAllowedRoles);
    // console.log("Is allowed:", normalizedAllowedRoles.includes(normalizedUserRole));
    
    if (!normalizedAllowedRoles.includes(normalizedUserRole)) {
      return res.status(403).json({
        error: true,
        message: `Forbidden: akses ditolak. Role ${userRole} tidak diizinkan`,
      });
    }
    
    // console.log("Role check passed!");
    next();
  };
};

module.exports = { verifyToken, checkRole };
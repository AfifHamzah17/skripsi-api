// // src/app.js
// const express = require("express");
// const dotenv = require("dotenv");
// const morgan = require("morgan");
// const cors = require("cors");

// // Load environment variables
// dotenv.config();

// // Import route modules
// const authRoutes = require("./routes/auth");
// const userRoutes = require("./routes/user");
// const alatRoutes = require("./routes/alat");
// const classRoutes = require("./routes/class");
// const teacherRoutes = require("./routes/teacher");
// const peminjamanRoutes = require("./routes/peminjaman");

// const app = express();

// // Middleware
// app.use(express.json());
// app.use(morgan("dev"));

// // Konfigurasi CORS untuk mengizinkan semua origin
// app.use(cors({
//   origin: '*',
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
//   credentials: false
// }));

// // Health check endpoint (penting untuk Cloud Run)
// app.get("/healthz", (req, res) => {
//   console.log("Health check requested");
//   res.status(200).send("OK");
// });

// // Debug endpoint untuk memeriksa koneksi Firestore
// app.get("/debug/firestore", async (req, res) => {
//   try {
//     const { getAllDocuments } = require("./utils/firestore");
//     console.log("Debug: Testing Firestore connection");
    
//     // Coba ambil data dari koleksi users
//     const users = await getAllDocuments("users");
    
//     res.status(200).json({
//       error: false,
//       message: "Firestore connection successful",
//       result: {
//         userCount: users.length,
//         sampleUser: users.length > 0 ? users[0] : null
//       }
//     });
//   } catch (error) {
//     console.error("Debug: Firestore connection failed", error);
//     res.status(503).json({
//       error: true,
//       message: "Firestore connection failed",
//       errorDetail: error.message
//     });
//   }
// });

// // API Routes
// app.use("/api/auth", authRoutes);
// app.use("/api/users", userRoutes);
// app.use("/api/alat", alatRoutes);
// app.use("/api/classes", classRoutes);
// app.use("/api/teachers", teacherRoutes);
// app.use("/api/peminjaman", peminjamanRoutes);

// // Global error handler
// app.use((err, req, res, next) => {
//   console.error("Global error handler:", err);
  
//   // Jika error terkait koneksi database
//   if (err.code === 16 || err.code === 7 || err.code === 5) {
//     return res.status(503).json({
//       error: true,
//       message: "Layanan tidak tersedia. Silakan coba beberapa saat lagi."
//     });
//   }
  
//   res.status(500).json({
//     error: true,
//     message: "Something went wrong!",
//     errorDetail: err.message
//   });
// });

// // Start the server local
// const PORT = process.env.PORT || 3000;
// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
//   console.log(`Debug endpoint available at http://localhost:${PORT}/debug/firestore`);
// });

// //start the server cloud run
// // const PORT = process.env.PORT || 8080;
// // app.listen(PORT, () => {
// //   console.log(`Server is running on port ${PORT}`);
// // });

// src/app.js
const express = require("express");
const dotenv = require("dotenv");
const morgan = require("morgan");
const cors = require("cors");

// Load environment variables
dotenv.config();

// Import route modules
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const alatRoutes = require("./routes/alat");
const classRoutes = require("./routes/class");
const teacherRoutes = require("./routes/teacher");
const peminjamanRoutes = require("./routes/peminjaman");
const pengembalianRoutes = require("./routes/pengembalian");
const laporanRoutes = require("./routes/laporan");
const notifikasiRoutes = require("./routes/notifikasi");
const dashboardRoutes = require("./routes/dashboard");

const app = express();

// Middleware
app.use(express.json());
app.use(morgan("dev"));

// Konfigurasi CORS untuk mengizinkan semua origin
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: false
}));

// Health check endpoint (penting untuk Cloud Run)
app.get("/healthz", (req, res) => {
  console.log("Health check requested");
  res.status(200).send("OK");
});

// Debug endpoints (hanya di development)
if (process.env.NODE_ENV === 'development') {
  const { verifyToken } = require("./middlewares/auth");
  const { checkRole } = require("./middlewares/auth");
  
  app.get("/debug/token", verifyToken, (req, res) => {
    res.json({
      message: "Token valid",
      user: req.user,
      role: req.user?.role,
      roleType: typeof req.user?.role,
      roleLowerCase: req.user?.role?.toLowerCase()
    });
  });

  app.get("/debug/role-check", verifyToken, checkRole("admin", "petugas"), (req, res) => {
    res.json({
      message: "Role check passed",
      user: req.user
    });
  });
  
  // Debug endpoint untuk memeriksa koneksi Firestore
  app.get("/debug/firestore", async (req, res) => {
    try {
      const { getAllDocuments } = require("./utils/firestore");
      console.log("Debug: Testing Firestore connection");
      
      // Coba ambil data dari koleksi users
      const users = await getAllDocuments("users");
      
      res.status(200).json({
        error: false,
        message: "Firestore connection successful",
        result: {
          userCount: users.length,
          sampleUser: users.length > 0 ? users[0] : null
        }
      });
    } catch (error) {
      console.error("Debug: Firestore connection failed", error);
      res.status(503).json({
        error: true,
        message: "Firestore connection failed",
        errorDetail: error.message
      });
    }
  });

  // Debug endpoint untuk memeriksa guru
  app.get("/debug/gurus", async (req, res) => {
    try {
      const { getAllDocuments } = require("./utils/firestore");
      console.log("Debug: Getting all gurus");
      
      const gurus = await getAllDocuments("guru");
      
      res.status(200).json({
        error: false,
        message: "Gurus retrieved successfully",
        result: gurus
      });
    } catch (error) {
      console.error("Debug: Failed to get gurus", error);
      res.status(503).json({
        error: true,
        message: "Failed to get gurus",
        errorDetail: error.message
      });
    }
  });
}

// API Routes - PASTIKAN URUTAN ROUTE BENAR
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/alat", alatRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/peminjaman", peminjamanRoutes);
app.use("/api/pengembalian", pengembalianRoutes);
app.use("/api/laporan", laporanRoutes);
app.use("/api/notifikasi", notifikasiRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
  
  // Jika error terkait koneksi database
  if (err.code === 16 || err.code === 7 || err.code === 5) {
    return res.status(503).json({
      error: true,
      message: "Layanan tidak tersedia. Silakan coba beberapa saat lagi."
    });
  }
  
  res.status(500).json({
    error: true,
    message: "Something went wrong!",
    errorDetail: err.message
  });
});

// Start server local
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  if (process.env.NODE_ENV === 'development') {
    console.log(`Debug endpoint available at http://localhost:${PORT}/debug/firestore`);
    console.log(`Guru debug endpoint available at http://localhost:${PORT}/debug/gurus`);
  }
});

module.exports = app;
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

// //src/app.js
// const express = require("express");
// const dotenv = require("dotenv");
// const morgan = require("morgan");
// const cors = require("cors");
// const helmet = require("helmet");
// const rateLimit = require("express-rate-limit");

// dotenv.config();

// const authRoutes = require("./routes/auth");
// const userRoutes = require("./routes/user");
// const alatRoutes = require("./routes/alat");
// const classRoutes = require("./routes/class");
// const teacherRoutes = require("./routes/teacher");
// const peminjamanRoutes = require("./routes/peminjaman");
// const laporanRoutes = require("./routes/laporan");
// const notifikasiRoutes = require("./routes/notifikasi");
// const dashboardRoutes = require("./routes/dashboard");
// const mapelRoutes = require('./routes/mapel');

// const app = express();

// app.use(express.json({ limit: '10mb' }));
// app.use(morgan("dev"));

// // ===================== SECURITY HEADERS =====================
// // Helmet otomatis set 15+ header keamanan (XSS, clickjacking, mime sniffing, dll)
// app.use(helmet());

// // ===================== RATE LIMITING =====================

// // 1) Global: anti DDoS, berlaku untuk SEMUA route
// const globalLimiter = rateLimit({
//   windowMs: 10 * 60 * 1000, // 15 menit
//   max: 10000, // max 100 request per IP per 15 menit
//   message: {
//     error: true,
//     message: 'Terlalu banyak permintaan. Silakan coba lagi dalam 10 menit.'
//   },
//   standardHeaders: true, // kirim info limit di header RateLimit-*
//   legacyHeaders: false, // matikan header X-RateLimit-*
// });
// app.use('/api', globalLimiter);

// // 2) Public endpoints: anti abuse, lebih longgar dari auth tapi lebih ketat dari global
// const publicLimiter = rateLimit({
//   windowMs: 10 * 60 * 1000,
//   max: 3000,
//   message: {
//     error: true,
//     message: 'Terlalu banyak permintaan data publik. Coba lagi nanti.'
//   }
// });

// // 3) Login: anti brute force password — sangat ketat
// const loginLimiter = rateLimit({
//   windowMs: 10 * 60 * 1000, // 15 menit
//   max: 100, // hanya 5x percobaan login per 15 menit
//   skipSuccessfulRequests: true, // reset counter jika login berhasil
//   message: {
//     error: true,
//     message: 'Terlalu banyak percobaan login. Akun dikunci sementara selama 10 menit.'
//   }
// });

// // 4) Register: anti spam pembuatan akun palsu
// const registerLimiter = rateLimit({
//   windowMs: 60 * 60 * 1000, // 1 jam
//   max: 3, // hanya 3x daftar per IP per jam
//   message: {
//     error: true,
//     message: 'Terlalu banyak percobaan registrasi. Silakan coba lagi dalam 1 jam.'
//   }
// });

// // ===================== CORS =====================
// app.use(cors({
//   origin: '*',
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
//   credentials: false
// }));

// // ===================== ROUTES =====================

// app.get("/healthz", (req, res) => {
//   res.status(200).send("OK");
// });

// app.get("/api", (req, res) => {
//   res.json({ message: "Hello World" });
// });

// // Auth: login & register punya rate limit masing-masing
// app.use("/api/auth/login", loginLimiter, authRoutes);
// app.use("/api/auth/register", registerLimiter, authRoutes);
// // Auth lainnya (logout dll) ikut global limit
// app.use("/api/auth", authRoutes);

// // Public mapel: pakai public limiter
// app.get("/api/mapel/public", publicLimiter, mapelRoutes);

// // Route lainnya: ikut global limit (100/15min)
// app.use("/api/users", userRoutes);
// app.use("/api/alat", alatRoutes);
// app.use("/api/classes", classRoutes);
// app.use("/api/teachers", teacherRoutes);
// app.use("/api/peminjaman", peminjamanRoutes);
// app.use("/api/laporan", laporanRoutes);
// app.use("/api/notifikasi", notifikasiRoutes);
// app.use("/api/dashboard", dashboardRoutes);
// // Mapel selain /public (CRUD butuh token)
// app.use('/api/mapel', mapelRoutes);

// // ===================== ERROR HANDLER =====================
// app.use((err, req, res, next) => {
//   console.error("Global error handler:", err);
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

// const PORT = process.env.PORT || 8080;
// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
//   if (process.env.NODE_ENV === 'development') {
//     console.log(`Debug endpoint available at http://localhost:${PORT}/debug/firestore`);
//     console.log(`Guru debug available at http://localhost:${PORT}/debug/gurus`);
//     console.log(`Rate limits: global=100/15min, login=5/15min, register=3/jam, public=30/15min`);
//   }
// });

// module.exports = app;

//src/app.js
// src/app.js
const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const morgan = require("morgan");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const startReminderCron = require('./cron/reminder');

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const alatRoutes = require("./routes/alat");
const classRoutes = require("./routes/class");
const teacherRoutes = require("./routes/teacher");
const peminjamanRoutes = require("./routes/peminjaman");
const laporanRoutes = require("./routes/laporan");
const notifikasiRoutes = require("./routes/notifikasi");
const dashboardRoutes = require("./routes/dashboard");
const mapelRoutes = require('./routes/mapel');

const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(morgan("dev"));

// ===================== SECURITY HEADERS =====================
app.use(helmet());

// ===================== CORS — HARUS PERTAMA SEBELUM RATE LIMITER =====================
// Kalau cors setelah rate limiter, response 429 TIDAK akan punya header CORS
// dan browser akan baca sebagai CORS error, bukan 429
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: false
}));

// ===================== RATE LIMITING =====================

// 1) Global: anti DDoS
const globalLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 menit
  max: 10000,
  message: {
    error: true,
    message: 'Terlalu banyak permintaan. Silakan coba lagi dalam 10 menit.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', globalLimiter);

// 2) Public endpoints
const publicLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3000,
  message: {
    error: true,
    message: 'Terlalu banyak permintaan data publik. Coba lagi nanti.'
  }
});

// 3) Login: anti brute force
const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 100,
  skipSuccessfulRequests: true,
  message: {
    error: true,
    message: 'Terlalu banyak percobaan login. Akun dikunci sementara selama 10 menit.'
  }
});

// 4) Register: anti spam
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: {
    error: true,
    message: 'Terlalu banyak percobaan registrasi. Silakan coba lagi dalam 1 jam.'
  }
});

// ===================== ROUTES =====================

app.get("/healthz", (req, res) => {
  res.status(200).send("OK");
});

app.get("/api", (req, res) => {
  res.json({ message: "Hello World" });
});

// Auth dengan rate limit khusus
app.use("/api/auth/login", loginLimiter, authRoutes);
app.use("/api/auth/register", registerLimiter, authRoutes);
app.use("/api/auth", authRoutes);

// Public mapel
app.get("/api/mapel/public", publicLimiter, mapelRoutes);

// Route lainnya
app.use("/api/users", userRoutes);
app.use("/api/alat", alatRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/peminjaman", peminjamanRoutes);
app.use("/api/laporan", laporanRoutes);
app.use("/api/notifikasi", notifikasiRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use('/api/mapel', mapelRoutes);

// ===================== ERROR HANDLER =====================
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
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

startReminderCron();

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
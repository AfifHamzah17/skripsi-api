Relasi dengan 7 modul yang kamu sebut:
Autentikasi & otorisasi → sudah lengkap.

Manajemen user (CRUD user oleh admin/petugas) → butuh getAllProfiles buat listing user.

Manajemen alat → fokus alat, gak perlu getAllProfiles.

Peminjaman alat → fokus transaksi alat, gak perlu getAllProfiles.

Laporan kerusakan → fokus laporan alat, gak perlu getAllProfiles.

Laporan statistik → bisa data gabungan, mungkin butuh data user tapi biasanya query khusus.

Export data → biasanya dari kumpulan data yang sudah ada.

| Endpoint                    | Method | Deskripsi                                       | Role Access   |
| --------------------------- | ------ | ----------------------------------------------- | ------------- |
| `/users`                    | GET    | Ambil daftar semua user (dengan paginasi)       | Petugas/Admin |
| `/users/:id`                | GET    | Ambil data user berdasarkan ID                  | Petugas/Admin |
| `/users`                    | POST   | Tambah user baru                                | Petugas/Admin |
| `/users/:id`                | PUT    | Update data user berdasarkan ID                 | Petugas/Admin |
| `/users/:id`                | DELETE | Hapus user berdasarkan ID                       | Petugas/Admin |
| `/users/:id/reset-password` | POST   | Reset password user (misal ke password default) | Petugas/Admin |

Hal yang perlu diperhatikan:
Validasi input harus ketat seperti register.

Hanya user dengan role petugas atau admin yang bisa akses.

Password harus di-hash saat create dan reset password.

Pastikan user yang diubah/dihapus benar-benar ada.

Untuk keamanan, jangan expose password.

Gunakan middleware auth dan role check.

Berikut adalah contoh test Postman untuk semua endpoint manajemen alat:

🔧 1. Tambah Alat
Method: POST
URL: http://localhost:8080/api/alat
Headers:

pgsql
Copy
Edit
Authorization: Bearer <TOKEN_PETUGAS>
Content-Type: application/json
Body (JSON):

json
Copy
Edit
{
  "nama": "Multimeter",
  "stok": 10,
  "kondisi": "baik"
}
Expected Response:

json
Copy
Edit
{
  "error": false,
  "message": "Alat berhasil ditambahkan",
  "result": {
    "id": "uuid-otomatis",
    "nama": "Multimeter",
    "stok": 10,
    "kondisi": "baik",
    "createdAt": "2025-05-26T..."
  }
}
🔍 2. Detail Alat
Method: GET
URL: http://localhost:8080/api/alat/<ID_ALAT>
Headers:

makefile
Copy
Edit
Authorization: Bearer <TOKEN_PETUGAS>
Expected Response:

json
Copy
Edit
{
  "error": false,
  "message": "Berhasil",
  "result": {
    "id": "uuid-otomatis",
    "nama": "Multimeter",
    "stok": 10,
    "kondisi": "baik",
    "createdAt": "..."
  }
}
🛠️ 3. Update Alat
Method: PUT
URL: http://localhost:8080/api/alat/<ID_ALAT>
Headers:

pgsql
Copy
Edit
Authorization: Bearer <TOKEN_PETUGAS>
Content-Type: application/json
Body:

json
Copy
Edit
{
  "nama": "Multimeter Digital",
  "stok": 15,
  "kondisi": "baik"
}
Expected Response:

json
Copy
Edit
{
  "error": false,
  "message": "Alat berhasil diperbarui"
}
🗑️ 4. Hapus Alat
Method: DELETE
URL: http://localhost:8080/api/alat/<ID_ALAT>
Headers:

makefile
Copy
Edit
Authorization: Bearer <TOKEN_PETUGAS>
Expected Response:

json
Copy
Edit
{
  "error": false,
  "message": "Alat berhasil dihapus"
}
🛑 Catatan:
Semua endpoint butuh token dari petugas atau admin.

Pastikan di Authorization header kamu isi:

php-template
Copy
Edit
Bearer <token hasil login>
Kalau alat tidak ditemukan, akan muncul:

json
Copy
Edit
{ "error": true, "message": "Alat tidak ditemukan" }
Kalau kamu butuh file Postman Collection (.json) untuk import langsung, tinggal bilang, nanti saya bantu buatkan.


3. Request Buat Peminjaman Alat
Method: POST

URL: http://localhost:3000/peminjaman (sesuaikan base URL)

Headers:

Authorization: Bearer <token>

Content-Type: application/json

Body (raw JSON):

json
Copy
Edit
{
  "alatId": "id-alat-yang-ada",
  "jumlah": 2
}
4. Request Lihat Semua Peminjaman (admin/petugas)
Method: GET

URL: http://localhost:3000/peminjaman

Headers:

Authorization: Bearer <token>

5. Request Lihat Peminjaman User Sendiri
Method: GET

URL: http://localhost:3000/peminjaman/my

Headers:

Authorization: Bearer <token>

6. Request Update Status Pengembalian Alat
Method: PUT

URL: http://localhost:3000/peminjaman/:id/return (ganti :id dengan id peminjaman)

Headers:

Authorization: Bearer <token>

Contoh Response Berhasil Buat Peminjaman:
json
Copy
Edit
{
  "error": false,
  "message": "Peminjaman berhasil dibuat",
  "result": {
    "id": "uuid-peminjaman",
    "userId": "uuid-user",
    "alatId": "uuid-alat",
    "jumlah": 2,
    "tanggalPinjam": "2025-05-26T10:00:00.000Z",
    "tanggalKembali": null,
    "status": "dipinjam",
    "createdAt": "2025-05-26T10:00:00.000Z"
  }
}
Kalau ada error, biasanya dapat status code 400/403/404 dan pesan JSON yang jelas.

1. POST /pengembalian
Tujuan: Tambah pengembalian alat baru
Headers:

Authorization: Bearer {token}

Content-Type: application/json

Body (JSON):

json
Copy
Edit
{
  "peminjamanId": "id_peminjaman_yang_valid",
  "kondisiAlat": "baik",
  "keterangan": "Alat dikembalikan tanpa kerusakan"
}
Response sukses (201):

json
Copy
Edit
{
  "error": false,
  "message": "Pengembalian berhasil dicatat",
  "result": {
    "id": "uuid-generated",
    "peminjamanId": "id_peminjaman_yang_valid",
    "tanggalPengembalian": "2025-05-26T12:34:56.789Z",
    "kondisiAlat": "baik",
    "keterangan": "Alat dikembalikan tanpa kerusakan",
    "createdAt": "2025-05-26T12:34:56.789Z",
    "dikembalikanOleh": "userId_yang_reset_password"
  }
}
2. GET /pengembalian
Tujuan: Ambil semua data pengembalian
Headers:

Authorization: Bearer {token}

Response sukses (200):

json
Copy
Edit
{
  "error": false,
  "message": "Berhasil mengambil daftar pengembalian",
  "result": [
    {
      "id": "uuid1",
      "peminjamanId": "id_peminjaman1",
      "tanggalPengembalian": "2025-05-25T08:00:00Z",
      "kondisiAlat": "baik",
      "keterangan": "",
      "createdAt": "2025-05-25T08:00:00Z",
      "dikembalikanOleh": "userId1"
    },
    {
      "id": "uuid2",
      "peminjamanId": "id_peminjaman2",
      "tanggalPengembalian": "2025-05-26T10:00:00Z",
      "kondisiAlat": "rusak ringan",
      "keterangan": "Ada sedikit goresan",
      "createdAt": "2025-05-26T10:00:00Z",
      "dikembalikanOleh": "userId2"
    }
  ]
}
3. GET /pengembalian/:id
Tujuan: Ambil data pengembalian berdasarkan ID
Headers:

Authorization: Bearer {token}

Response sukses (200):

json
Copy
Edit
{
  "error": false,
  "message": "Berhasil mengambil data pengembalian",
  "result": {
    "id": "uuid1",
    "peminjamanId": "id_peminjaman1",
    "tanggalPengembalian": "2025-05-25T08:00:00Z",
    "kondisiAlat": "baik",
    "keterangan": "",
    "createdAt": "2025-05-25T08:00:00Z",
    "dikembalikanOleh": "userId1"
  }
}
Tips saat testing di Postman:
Pastikan token JWT valid dan punya role petugas atau admin, supaya lolos middleware verifyAlatAccess.

Gunakan endpoint POST /peminjaman untuk buat dulu data peminjaman supaya peminjamanId valid dan bisa dipakai di pengembalian.

Jika pengembalian sudah dibuat untuk peminjaman tertentu, tidak bisa buat pengembalian kedua untuk peminjaman yang sama (akan error).

Lihat response error kalau ada input yang kurang lengkap atau ID tidak ditemukan.

Sip! Berikut aku buatkan contoh **Postman Collection** sederhana untuk test API **laporan peminjaman** dengan autentikasi dan role check.

---

## Contoh Test Postman API - Laporan Peminjaman

### 1. **Login User (untuk dapat token)**

* **Method:** POST
* **URL:** `http://localhost:3000/auth/login`
* **Body (JSON):**

```json
{
  "email": "admin@example.com",
  "password": "Password123!"
}
```

* **Response:**

```json
{
  "error": false,
  "message": "Login berhasil",
  "result": {
    "userId": "uuid-user-id",
    "nama": "Admin",
    "email": "admin@example.com",
    "role": "admin",
    "token": "JWT_TOKEN_HERE"
  }
}
```

> Simpan `token` yang didapat untuk dipakai di header request berikutnya.

---

### 2. **Get Laporan Peminjaman**

* **Method:** GET
* **URL:** `http://localhost:3000/laporan/peminjaman`
* **Headers:**

  * `Authorization: Bearer JWT_TOKEN_HERE`  (pakai token dari login)
* **Response (Contoh sukses):**

```json
{
  "error": false,
  "message": "Berhasil mengambil laporan peminjaman",
  "result": [
    {
      "id": "peminjaman-uuid",
      "userId": "user-uuid",
      "userName": "Budi",
      "alatId": "alat-uuid",
      "alatName": "Microscope",
      "qty": 2,
      "tanggalPinjam": "2025-05-26T10:00:00.000Z",
      "tanggalKembali": "2025-05-30T10:00:00.000Z",
      "status": "dipinjam"
    },
    {
      "id": "peminjaman-uuid2",
      "userId": "user-uuid2",
      "userName": "Sari",
      "alatId": "alat-uuid2",
      "alatName": "Beaker",
      "qty": 5,
      "tanggalPinjam": "2025-05-20T10:00:00.000Z",
      "tanggalKembali": "2025-05-21T10:00:00.000Z",
      "status": "dikembalikan"
    }
  ]
}
```

---

### 3. **Get Laporan Peminjaman Berdasarkan Status**

* **Method:** GET
* **URL:** `http://localhost:3000/laporan/peminjaman?status=dipinjam`
* **Headers:**

  * `Authorization: Bearer JWT_TOKEN_HERE`
* **Response:**
  Hanya menampilkan peminjaman yang statusnya `"dipinjam"`.

---

### 4. **Cek Error Unauthorized**

* Request tanpa header Authorization atau dengan token yang salah, harus dapat:

```json
{
  "error": true,
  "message": "Token tidak ditemukan" // atau "Token tidak valid"
}
```

---

### **Import JSON Postman Collection**

Kalau kamu mau import ke Postman langsung, ini contoh JSON-nya:

```json
{
  "info": {
    "name": "API Laporan Peminjaman",
    "_postman_id": "a1b2c3d4-e5f6-7890-abcd-1234567890ef",
    "description": "Collection test untuk laporan peminjaman",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Login",
      "request": {
        "method": "POST",
        "header": [{ "key": "Content-Type", "value": "application/json" }],
        "url": { "raw": "http://localhost:3000/auth/login", "protocol": "http", "host": ["localhost"], "port": "3000", "path": ["auth","login"] },
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"admin@example.com\",\n  \"password\": \"Password123!\"\n}"
        }
      },
      "response": []
    },
    {
      "name": "Get Laporan Peminjaman",
      "request": {
        "method": "GET",
        "header": [
          { "key": "Authorization", "value": "Bearer {{token}}" }
        ],
        "url": {
          "raw": "http://localhost:3000/laporan/peminjaman",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["laporan", "peminjaman"]
        }
      },
      "response": []
    },
    {
      "name": "Get Laporan Peminjaman Status Dipinjam",
      "request": {
        "method": "GET",
        "header": [
          { "key": "Authorization", "value": "Bearer {{token}}" }
        ],
        "url": {
          "raw": "http://localhost:3000/laporan/peminjaman?status=dipinjam",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["laporan", "peminjaman"],
          "query": [{ "key": "status", "value": "dipinjam" }]
        }
      },
      "response": []
    }
  ]
}
```

**Catatan:**

* Ganti `{{token}}` dengan token yang kamu dapat dari endpoint login (bisa set di Postman environment variable).
* URL `localhost:3000` sesuaikan dengan base URL server kamu.

---

Kalau mau, aku bisa bantu buatkan export file `.json` Postman-nya juga supaya tinggal import aja, gimana?

Berikut contoh **test API Postman** untuk modul **Laporan Transaksi** yang sudah kita buat:

---

## Postman Test Setup untuk `GET /laporan`

### 1. Request Info

* **Method:** GET
* **URL:** `http://localhost:3000/laporan`
* **Headers:**

  * `Authorization: Bearer <token-valid>`
    *(pastikan token user yang role-nya `admin` atau `petugas`)*

### 2. Query Params (opsional)

* `startDate` (string, ISO date), contoh: `2025-05-01T00:00:00Z`
* `endDate` (string, ISO date), contoh: `2025-05-31T23:59:59Z`

---

### 3. Contoh Pengujian:

| Parameter | Value                  | Keterangan                      |
| --------- | ---------------------- | ------------------------------- |
| startDate | `2025-05-01T00:00:00Z` | Ambil transaksi dari 1 Mei 2025 |
| endDate   | `2025-05-31T23:59:59Z` | Sampai 31 Mei 2025              |

---

### 4. Response yang diharapkan sukses:

```json
{
  "error": false,
  "message": "Laporan transaksi berhasil diambil",
  "result": [
    {
      "id": "id_peminjaman_1",
      "type": "peminjaman",
      "tanggal": "2025-05-25T09:00:00Z",
      "user": {
        "id": "user123",
        "nama": "Budi Santoso",
        "role": "petugas"
      },
      "alat": {
        "id": "alat001",
        "nama": "Microscope"
      },
      "jumlah": 2,
      "status": "dipinjam",
      "keterangan": "Untuk praktikum biologi"
    },
    {
      "id": "id_pengembalian_1",
      "type": "pengembalian",
      "tanggal": "2025-05-26T14:00:00Z",
      "user": {
        "id": "user123",
        "nama": "Budi Santoso",
        "role": "petugas"
      },
      "alat": {
        "id": "alat001",
        "nama": "Microscope"
      },
      "jumlah": 2,
      "kondisi": "baik",
      "keterangan": "Pengembalian tepat waktu"
    }
    // ... data lain
  ]
}
```

---

### 5. Error responses yang mungkin muncul:

* **401 Unauthorized**
  Jika token tidak disertakan atau invalid:

  ```json
  {
    "error": true,
    "message": "Unauthorized"
  }
  ```

* **403 Forbidden**
  Jika user role bukan `admin` atau `petugas`:

  ```json
  {
    "error": true,
    "message": "Forbidden: akses ditolak"
  }
  ```

* **500 Server Error**
  Jika terjadi masalah server:

  ```json
  {
    "error": true,
    "message": "Terjadi kesalahan saat mengambil laporan"
  }
  ```

---

## Cara Tes di Postman:

1. **Set Authorization:**

   * Pilih tab *Authorization*
   * Type: `Bearer Token`
   * Masukkan token JWT yang valid.

2. **Atur URL:**

   * `http://localhost:3000/laporan`
   * Tambahkan query params jika perlu, contoh:

     ```
     http://localhost:3000/laporan?startDate=2025-05-01T00:00:00Z&endDate=2025-05-31T23:59:59Z
     ```

3. **Send Request**

4. **Cek Response**

---

Kalau mau aku bisa bantu buatkan koleksi Postman lengkap (.json) yang bisa kamu import langsung ke Postman.
Mau?


const Notification = require("../models/Notification");
const notificationModel = new Notification(db);

// Contoh buat notif saat peminjaman dibuat
await notificationModel.create({
  userId: peminjamId,
  type: "peminjaman",
  message: `Anda telah meminjam alat ${alatNama} sejumlah ${jumlah}.`,
  relatedId: peminjamanId,
});

Berikut contoh pengujian API **Notifikasi** dengan Postman lengkap, step by step:

---

### 1. Setup Header Authorization

* Key: `Authorization`
* Value: `Bearer <token_jwt_user>`
  (ganti `<token_jwt_user>` dengan token yang valid, misalnya hasil login)

---

### 2. Ambil Semua Notifikasi User

* **Method**: GET
* **URL**: `http://localhost:3000/api/notifikasi`
* **Headers**: Authorization: Bearer `<token_jwt_user>`

**Response (200 OK)**

```json
{
  "error": false,
  "notifications": [
    {
      "id": "uuid-1234-5678",
      "userId": "user123",
      "type": "peminjaman",
      "message": "Anda telah meminjam alat kamera sebanyak 1.",
      "relatedId": "peminjaman123",
      "isRead": false,
      "createdAt": "2025-05-26T12:00:00.000Z"
    },
    {
      "id": "uuid-9876-5432",
      "userId": "user123",
      "type": "pengembalian",
      "message": "Anda telah mengembalikan alat kamera.",
      "relatedId": "pengembalian456",
      "isRead": true,
      "createdAt": "2025-05-25T15:30:00.000Z"
    }
  ]
}
```

---

### 3. Tandai Notifikasi Sudah Dibaca

* **Method**: POST

* **URL**: `http://localhost:3000/api/notifikasi/<notificationId>/read`
  Ganti `<notificationId>` dengan ID notifikasi yang ingin ditandai sudah dibaca, contoh: `uuid-1234-5678`

* **Headers**: Authorization: Bearer `<token_jwt_user>`

**Response (200 OK)**

```json
{
  "error": false,
  "message": "Notifikasi berhasil ditandai sudah dibaca"
}
```

---

### Tips Testing Postman

* Pastikan token JWT yang kamu gunakan masih valid dan sudah login.
* Saat membuat data baru (misalnya di modul peminjaman), coba lihat apakah notifikasi muncul di response GET notifikasi.
* Cek error handling kalau token salah atau akses tidak diizinkan.

---

Kalau mau aku bisa juga buatkan **export Postman collection** yang langsung import di Postman kamu, biar tinggal klik jalanin. Mau?


Oke! Berikut contoh **Test Postman** untuk endpoint dashboard stats yang kita buat:

---

### 1. Endpoint

```
GET http://localhost:PORT/dashboard/stats?guruId=ID_GURU&periode=3
```

Ganti:

* `PORT` sesuai port server kamu jalan (misal 3000)
* `ID_GURU` dengan user ID guru yang valid di database kamu
* `periode` optional, default 1 (bulan). Bisa 1, 3, atau 6

---

### 2. Headers

* `Authorization: Bearer YOUR_ACCESS_TOKEN`
  (Token yang kamu dapatkan saat login user yang punya akses, misal admin/petugas)

---

### 3. Contoh Response sukses

```json
{
  "error": false,
  "message": "Statistik peminjaman berhasil diambil",
  "result": {
    "guru": {
      "id": "1234-uuid",
      "nama": "Budi Santoso",
      "mataPelajaran": "Matematika"
    },
    "peminjamanDalamPeriode": 15,
    "kelasTerbanyakMeminjam": "11-A",
    "alatDipakai": [
      {
        "alat": {
          "id": "alat-uuid-1",
          "nama": "Proyektor",
          "stok": 5,
          "kondisi": "baik",
          "createdAt": "2025-05-20T10:00:00.000Z"
        },
        "pemakaian": 10
      },
      {
        "alat": {
          "id": "alat-uuid-2",
          "nama": "Speaker",
          "stok": 3,
          "kondisi": "baik",
          "createdAt": "2025-05-18T09:00:00.000Z"
        },
        "pemakaian": 7
      }
    ]
  }
}
```

---

### 4. Contoh Response error (guru tidak ditemukan)

```json
{
  "error": true,
  "message": "Guru tidak ditemukan"
}
```

---

### 5. Test Steps di Postman

* Buat request GET
* Masukkan URL lengkap dengan query param `guruId` dan `periode`
* Di tab Headers, masukkan key `Authorization` dengan value `Bearer your_jwt_token`
* Kirim request
* Cek hasil JSON-nya apakah sesuai contoh sukses atau error

---

Kalau mau aku bantu buatkan Postman collection JSON-nya juga supaya tinggal import, bilang aja ya!

Berikut adalah **test Postman API** untuk **modul manajemen kelas dan guru** yang barusan kita buat. Pastikan token sudah digunakan (Bearer Token dari login admin/petugas).

---

### 🔐 Auth Header (untuk semua request):

* Tambahkan di tab `Authorization`:

  * **Type:** Bearer Token
  * **Token:** `<isi token JWT dari login>`

---

## 📚 KELAS

### ✅ 1. Tambah Kelas

**POST** `/api/classes`

```json
{
  "name": "11-A"
}
```

### ✅ 2. Lihat Semua Kelas

**GET** `/api/classes`

---

## 👨‍🏫 GURU

### ✅ 3. Tambah Guru

**POST** `/api/teachers`

```json
{
  "nama": "Budi Hartono",
  "nip": "123456789",
  "subjects": ["Matematika", "Fisika"],
  "classes": ["id_kelas_1", "id_kelas_2"] 
}
```

> `classes` berisi array ID kelas. Dapatkan ID-nya dari response GET `/api/classes`.

### ✅ 4. Lihat Semua Guru

**GET** `/api/teachers`

---

## 📌 Tips:

* Gunakan \[**Postman Environment Variable**] untuk simpan `{{token}}` agar tidak copy-paste manual.
* Kalau perlu saya bantu juga export `.json` collection Postman-nya, tinggal bilang aja.

---

Lanjut ke integrasi guru/kelas dengan peminjaman atau modul berikutnya?

Berikut adalah **daftar modul** yang sudah kamu kerjakan **beserta statusnya**, lalu saya sarankan apa **modul berikutnya** untuk dilanjutkan:

---

### ✅ **Modul yang Sudah Selesai:**

1. **Auth** (Login, Register, Profile)
2. **Manajemen User**
3. **Manajemen Alat**
4. **Peminjaman Alat**
5. **Pengembalian Alat**
6. **Laporan Peminjaman**
7. **Laporan Pengembalian + Peminjaman Gabungan**
8. **Dashboard Statistik**
9. **Manajemen Kelas**
10. **Manajemen Guru**

---

### ✅ Sudah Diterapkan:

* OOP-style (relasi antar dokumen Firestore seperti `belongsTo`, `hasMany`)
* Middleware (autentikasi, otorisasi berdasarkan role)
* Normalisasi data (`toLowerCase`)
* Validasi input dan integrasi dengan Postman

---

### 🧩 Modul Yang Masih Bisa Ditambahkan:

Berikut **modul lanjutan** atau fitur tambahan (jika dibutuhkan):

#### 🔒 11. **Audit Log / Riwayat Aksi**

Melacak siapa yang menambahkan / mengubah / menghapus alat, peminjaman, dll.

* Berguna untuk akuntabilitas sistem.

#### 📤 12. **Export PDF / CSV**

Untuk ekspor laporan ke:

* **PDF** (misal pakai `pdfkit`)
* **CSV** (misal pakai `fast-csv`)

#### 🧮 13. **Notifikasi Peminjaman Mendekati Jatuh Tempo**

Misal: kirim notifikasi ke user atau admin jika peminjaman belum dikembalikan 1 hari sebelum tanggal kembali.

#### 📱 14. **API untuk Mobile / Integrasi QR Code**

* Scan QR code alat untuk langsung pinjam/kembali.
* Cocok kalau ada pengembangan mobile app ke depannya.

#### 📊 15. **Laporan Peminjaman per Mapel / per Guru**

Buat tab khusus rekap peminjaman berdasarkan:

* **Mata pelajaran**
* **Guru**
* **Rata-rata durasi pinjam**

---

### 🔄 Rekomendasi Selanjutnya:

**Lanjut ke:**

* Modul **Audit Log** untuk rekam aktivitas
* Atau mulai **Export PDF/CSV**

> Mau saya bantu buat salah satu dari itu? Atau ada rencana tambahan dari kamu dulu?

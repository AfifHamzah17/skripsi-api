const db = require("../utils/firestore");

class LaporanController {
  constructor() {
    this.peminjamanRef = db.collection("peminjaman");
    this.pengembalianRef = db.collection("pengembalian");
    this.alatRef = db.collection("alat");
    this.userRef = db.collection("users");
  }

  // helper ambil data user by id
  async getUserData(userId) {
    const userDoc = await this.userRef.doc(userId).get();
    return userDoc.exists ? userDoc.data() : null;
  }

  // helper ambil data alat by id
  async getAlatData(alatId) {
    const alatDoc = await this.alatRef.doc(alatId).get();
    return alatDoc.exists ? alatDoc.data() : null;
  }

  getLaporan = async (req, res) => {
    try {
      // Optional filter: tanggal mulai & tanggal akhir
      const { startDate, endDate } = req.query;

      let peminjamanQuery = this.peminjamanRef.orderBy("tanggalPinjam", "desc");
      let pengembalianQuery = this.pengembalianRef.orderBy("tanggalKembali", "desc");

      if (startDate) {
        peminjamanQuery = peminjamanQuery.where("tanggalPinjam", ">=", startDate);
        pengembalianQuery = pengembalianQuery.where("tanggalKembali", ">=", startDate);
      }
      if (endDate) {
        peminjamanQuery = peminjamanQuery.where("tanggalPinjam", "<=", endDate);
        pengembalianQuery = pengembalianQuery.where("tanggalKembali", "<=", endDate);
      }

      const [peminjamanSnapshot, pengembalianSnapshot] = await Promise.all([
        peminjamanQuery.get(),
        pengembalianQuery.get(),
      ]);

      const peminjamanList = [];
      for (const doc of peminjamanSnapshot.docs) {
        const data = doc.data();
        const user = await this.getUserData(data.userId);
        const alat = await this.getAlatData(data.alatId);

        peminjamanList.push({
          id: doc.id,
          type: "peminjaman",
          tanggal: data.tanggalPinjam,
          user: user ? { id: user.id, nama: user.nama, role: user.role } : null,
          alat: alat ? { id: alat.id, nama: alat.nama } : null,
          jumlah: data.jumlah,
          status: data.status,
          keterangan: data.keterangan || "",
        });
      }

      const pengembalianList = [];
      for (const doc of pengembalianSnapshot.docs) {
        const data = doc.data();
        const user = await this.getUserData(data.userId);
        const alat = await this.getAlatData(data.alatId);

        pengembalianList.push({
          id: doc.id,
          type: "pengembalian",
          tanggal: data.tanggalKembali,
          user: user ? { id: user.id, nama: user.nama, role: user.role } : null,
          alat: alat ? { id: alat.id, nama: alat.nama } : null,
          jumlah: data.jumlah,
          kondisi: data.kondisi || "",
          keterangan: data.keterangan || "",
        });
      }

      // Gabungkan & urutkan berdasarkan tanggal desc
      const laporanGabungan = [...peminjamanList, ...pengembalianList].sort((a, b) => {
        return new Date(b.tanggal) - new Date(a.tanggal);
      });

      return res.status(200).json({
        error: false,
        message: "Laporan transaksi berhasil diambil",
        result: laporanGabungan,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        error: true,
        message: "Terjadi kesalahan saat mengambil laporan",
      });
    }
  };
}

module.exports = LaporanController;

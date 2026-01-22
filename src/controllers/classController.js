// src/controllers/classController.js
const { getCollection } = require("../utils/firestore"); // Perbaikan di sini
const ClassModel = require("../models/class");

class ClassController {
  static async createClass(req, res) {
    try {
      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ error: true, message: "Nama kelas wajib diisi" });
      }

      const classesRef = getCollection("classes"); // Gunakan getCollection
      // cek duplikat nama kelas
      const existing = await classesRef.where("name", "==", name).get();
      if (!existing.empty) {
        return res.status(400).json({ error: true, message: "Kelas sudah ada" });
      }

      const id = require("uuid").v4();
      const newClass = new ClassModel(id, name);

      await classesRef.doc(id).set(newClass);

      res.status(201).json({ error: false, message: "Kelas berhasil dibuat", class: newClass });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: true, message: "Server error" });
    }
  }

  static async getAllClasses(req, res) {
    try {
      const classesRef = getCollection("classes"); // Gunakan getCollection
      const snapshot = await classesRef.get();

      const classes = [];
      snapshot.forEach(doc => classes.push(doc.data()));

      res.status(200).json({ error: false, classes });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: true, message: "Server error" });
    }
  }
}

module.exports = ClassController;
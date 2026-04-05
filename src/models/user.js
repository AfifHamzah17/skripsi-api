const { createDocument, getDocumentById, getAllDocuments, queryDocuments, updateDocument, deleteDocument } = require("../utils/firestore");
const bcrypt = require('bcryptjs');

class User {
  constructor() { this.col = "users"; }

  async create(data) {
    try {
      if (data.password) data.password = await bcrypt.hash(data.password, 10);
      data.createdAt = new Date().toISOString();
      return await createDocument(this.col, data);
    } catch (e) { console.error("User create:", e.message); throw e; }
  }

  async findAll() {
    try { return await getAllDocuments(this.col); }
    catch (e) { console.error("User findAll:", e.message); throw e; }
  }

  async findById(id) {
    try { return await getDocumentById(this.col, id); }
    catch (e) { console.error("User findById:", e.message); throw e; }
  }

  async findByEmail(email) {
    try { const list = await queryDocuments(this.col, [{ field: "email", operator: "==", value: email }]); return list[0] || null; }
    catch (e) { console.error("User findByEmail:", e.message); throw e; }
  }

  async findByNip(nip) {
    try { const list = await queryDocuments(this.col, [{ field: "nip", operator: "==", value: nip }]); return list[0] || null; }
    catch (e) { console.error("User findByNip:", e.message); throw e; }
  }

  async findByNisn(nisn) {
    try { const list = await queryDocuments(this.col, [{ field: "nisn", operator: "==", value: nisn }]); return list[0] || null; }
    catch (e) { console.error("User findByNisn:", e.message); throw e; }
  }

  async findByRole(role) {
    try { return await queryDocuments(this.col, [{ field: "role", operator: "==", value: role }]); }
    catch (e) { console.error("User findByRole:", e.message); throw e; }
  }

  async update(id, data) {
    try {
      if (data.password) data.password = await bcrypt.hash(data.password, 10);
      data.updatedAt = new Date().toISOString();
      return await updateDocument(this.col, id, data);
    } catch (e) { console.error("User update:", e.message); throw e; }
  }

  async delete(id) {
    try { await deleteDocument(this.col, id); return true; }
    catch (e) { console.error("User delete:", e.message); throw e; }
  }

  async findTeacherBySubject(mapel) {
    try { const G = require('./guru'); const g = await new G().findByMapel(mapel); return g?.[0] || null; }
    catch (e) { console.error("findTeacherBySubject:", e.message); return null; }
  }
}

module.exports = User;
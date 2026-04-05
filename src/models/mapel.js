// src/models/mapel.js
const firestore = require('../utils/firestore');

const createMapel = async (data) => {
  try {
    const result = await firestore.createDocument('mapel', data);
    return { error: false, result };
  } catch (err) {
    return { error: true, message: err.message };
  }
};

const getAllMapel = async () => {
  try {
    const result = await firestore.getAllDocuments('mapel');
    return { error: false, result };
  } catch (err) {
    return { error: true, message: err.message };
  }
};

const updateMapel = async (id, data) => {
  try {
    await firestore.updateDocument('mapel', id, data);
    return { error: false, message: 'Mapel diperbarui' };
  } catch (err) {
    return { error: true, message: err.message };
  }
};

const deleteMapel = async (id) => {
  try {
    await firestore.deleteDocument('mapel', id);
    return { error: false, message: 'Mapel dihapus' };
  } catch (err) {
    return { error: true, message: err.message };
  }
};

module.exports = { createMapel, getAllMapel, updateMapel, deleteMapel };
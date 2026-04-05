const mapelModel = require('../models/mapel');

// Public: hanya nama mapel, tanpa data sensitif
exports.getPublicList = async (req, res) => {
  try {
    const result = await mapelModel.getAllMapel();
    if (result.error) return res.status(500).json(result);
    const names = (result.result || []).map(m => m.nama || m).filter(Boolean);
    res.json({ error: false, result: names });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message });
  }
};

exports.getList = async (req, res) => {
  try {
    const result = await mapelModel.getAllMapel();
    if (result.error) return res.status(500).json(result);
    res.json({ error: false, result: result.result });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message });
  }
};

exports.addMapel = async (req, res) => {
  try {
    const { nama, kelas, dibuatOleh } = req.body;
    if (!nama || !nama.trim()) return res.status(400).json({ error: true, message: 'Nama mapel wajib diisi' });
    const data = { nama: nama.trim() };
    if (kelas) data.kelas = kelas.trim();
    if (dibuatOleh) data.dibuatOleh = dibuatOleh;
    data.createdAt = new Date().toISOString();
    const result = await mapelModel.createMapel(data);
    if (result.error) return res.status(500).json(result);
    res.status(201).json({ error: false, result: result.result, message: 'Mapel ditambahkan' });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message });
  }
};

exports.editMapel = async (req, res) => {
  try {
    const { nama, kelas } = req.body;
    if (!nama || !nama.trim()) return res.status(400).json({ error: true, message: 'Nama mapel wajib diisi' });
    const data = { nama: nama.trim(), updatedAt: new Date().toISOString() };
    if (kelas !== undefined && kelas !== null) data.kelas = typeof kelas === 'string' ? kelas.trim() : '';
    const result = await mapelModel.updateMapel(req.params.id, data);
    if (result.error) return res.status(500).json(result);
    res.json({ error: false, message: 'Mapel diperbarui' });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message });
  }
};

exports.removeMapel = async (req, res) => {
  try {
    const result = await mapelModel.deleteMapel(req.params.id);
    if (result.error) return res.status(500).json(result);
    res.json({ error: false, message: 'Mapel dihapus' });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message });
  }
};
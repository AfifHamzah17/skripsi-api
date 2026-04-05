// src/routes/mapel.js
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/auth');
const mapelCtrl = require('../controllers/mapelController');

// Public: khusus untuk halaman register, tanpa token   
router.get('/public', mapelCtrl.getPublicList);

// Protected: butuh token
router.get('/', verifyToken, mapelCtrl.getList);
router.post('/', verifyToken, mapelCtrl.addMapel);
router.put('/:id', verifyToken, mapelCtrl.editMapel);
router.delete('/:id', verifyToken, mapelCtrl.removeMapel);

module.exports = router;
// src/controllers/notifikasiController.js
const notifSvc = require('../services/notifikasi-service');
const rh = require('../utils/response-handler');

class NotifikasiController {
  static async getByUser(req, res) {
    try {
      const list = await notifSvc.getByUser(req.user.id);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return rh.success(res, 200, { result: list });
    } catch (e) { return rh.error(res, 500, e.message); }
  }

  static async unreadCount(req, res) {
    try {
      const count = await notifSvc.getUnreadCount(req.user.id);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return rh.success(res, 200, { result: count });
    } catch (e) { return rh.error(res, 500, e.message); }
  }

  static async markRead(req, res) {
    try { await notifSvc.markRead(req.params.id); return rh.success(res, 200, { message: 'Ditandai sudah dibaca' }); }
    catch (e) { return rh.error(res, 500, e.message); }
  }

  static async markAllRead(req, res) {
    try { const count = await notifSvc.markAllRead(req.user.id); return rh.success(res, 200, { message: `${count} notifikasi ditandai sudah dibaca` }); }
    catch (e) { return rh.error(res, 500, e.message); }
  }
}

module.exports = NotifikasiController;
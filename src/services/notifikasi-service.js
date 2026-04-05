const { createDocument, queryDocuments, updateDocument } = require("../utils/firestore");

const EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;
const FOOTER = ' (Notifikasi ini akan hilang dalam 7 hari)';
const notExpired = d => { const now = new Date().toISOString(); return !d.expiresAt || d.expiresAt > now; };

const createNotif = async (userId, message, type = 'info', relatedId = null, link = null) => {
  if (!userId) return;
  return await createDocument('notifikasi', { userId, message: message + FOOTER, type, relatedId, link, read: false, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + EXPIRE_MS).toISOString() });
};

const getByUser = async (userId) => {
  const docs = await queryDocuments('notifikasi', [{ field: 'userId', operator: '==', value: userId }]);
  return docs.filter(notExpired).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const markRead = async (id) => updateDocument('notifikasi', id, { read: true });

const markAllRead = async (userId) => {
  const docs = await queryDocuments('notifikasi', [{ field: 'userId', operator: '==', value: userId }, { field: 'read', operator: '==', value: false }]);
  const active = docs.filter(notExpired);
  for (const d of active) await updateDocument('notifikasi', d.id, { read: true });
  return active.length;
};

const getUnreadCount = async (userId) => {
  const docs = await queryDocuments('notifikasi', [{ field: 'userId', operator: '==', value: userId }, { field: 'read', operator: '==', value: false }]);
  return docs.filter(notExpired).length;
};

module.exports = { createNotif, getByUser, markRead, markAllRead, getUnreadCount };
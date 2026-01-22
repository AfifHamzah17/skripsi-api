class Notification {
  constructor(db) {
    this.collection = db.collection("notifications");
  }

  async create({ userId, type, message, relatedId }) {
    const id = require("uuid").v4();
    const newNotification = {
      id,
      userId,
      type,       // contoh: 'peminjaman', 'pengembalian', 'reminder'
      message,
      relatedId,  // id peminjaman atau pengembalian terkait
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    await this.collection.doc(id).set(newNotification);
    return newNotification;
  }

  async getByUser(userId) {
    const snapshot = await this.collection.where("userId", "==", userId).orderBy("createdAt", "desc").get();
    const notifications = [];
    snapshot.forEach(doc => {
      notifications.push(doc.data());
    });
    return notifications;
  }

  async markAsRead(notificationId) {
    const docRef = this.collection.doc(notificationId);
    const doc = await docRef.get();
    if (!doc.exists) throw new Error("Notification tidak ditemukan");
    await docRef.update({ isRead: true });
  }
}

module.exports = Notification;

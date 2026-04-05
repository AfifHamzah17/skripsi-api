const { Storage } = require("@google-cloud/storage");
const storage = new Storage({ projectId: "skripsiapi17" });
const BUCKET_NAME = "skrispibucket";

const uploadToBucket = async ({ buffer, filename, mimetype, subfolder = "" }) => {
  const fullPath = subfolder ? `${subfolder}/${filename}` : filename;
  const bucket = storage.bucket(BUCKET_NAME);
  const file = bucket.file(fullPath);
  await new Promise((resolve, reject) => {
    const stream = file.createWriteStream({ metadata: { contentType: mimetype }, resumable: false });
    stream.on("error", reject);
    stream.on("finish", resolve);
    stream.end(buffer);
  });
  await file.makePublic();
  return `https://storage.googleapis.com/${BUCKET_NAME}/${fullPath}`;
};

const deleteFromBucket = async (url) => {
  if (!url || !url.includes(BUCKET_NAME)) return true;
  try {
    const filename = url.split(`${BUCKET_NAME}/`)[1];
    if (!filename) return true;
    const file = storage.bucket(BUCKET_NAME).file(filename);
    const [exists] = await file.exists();
    if (exists) await file.delete();
    return true;
  } catch (err) {
    console.error("Gagal hapus file lama:", err.message);
    return false;
  }
};

module.exports = { uploadToBucket, deleteFromBucket };
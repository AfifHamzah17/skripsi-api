const { Firestore } = require("@google-cloud/firestore");

let firestore;
try {
  firestore = new Firestore({ projectId: "skripsiapi17", databaseId: "skripsidb" });
  firestore.collection("test").limit(1).get().then(() => console.log("Firestore OK")).catch(e => console.error("Firestore FAIL:", e.message));
} catch (e) { console.error("Firestore init error:", e); throw e; }

const getCollection = c => firestore.collection(c);

const getAllDocuments = async c => {
  try { const s = await getCollection(c).get(); const d = []; s.forEach(doc => { const x = doc.data(); x.id = doc.id; d.push(x); }); return d; }
  catch (e) { console.error(`getAllDocuments(${c}):`, e.message); throw e; }
};

const getDocumentById = async (c, id) => {
  try { const doc = await getCollection(c).doc(id).get(); if (!doc.exists) return null; const x = doc.data(); x.id = doc.id; return x; }
  catch (e) { console.error(`getDocumentById(${c}/${id}):`, e.message); throw e; }
};

const queryDocuments = async (c, filters) => {
  try {
    let q = getCollection(c);
    for (const f of filters) { if (f.value === undefined || f.value === null) continue; q = q.where(f.field, f.operator, f.value); }
    const s = await q.get(); const d = []; s.forEach(doc => { const x = doc.data(); x.id = doc.id; d.push(x); }); return d;
  } catch (e) { console.error(`queryDocuments(${c}):`, e.message); throw e; }
};

const createDocument = async (c, data) => {
  try { const ref = getCollection(c).doc(); const id = ref.id; const doc = { id, ...data, createdAt: new Date().toISOString() }; await ref.set(doc); return { id, ...doc }; }
  catch (e) { console.error(`createDocument(${c}):`, e.message); throw e; }
};

const updateDocument = async (c, docId, data) => {
  try {
    // FIX: filter undefined & null sebelum kirim ke Firestore
    const clean = { updatedAt: new Date().toISOString() };
    for (const [k, v] of Object.entries(data)) { if (v !== undefined && v !== null) clean[k] = v; }
    const ref = getCollection(c).doc(docId);
    await ref.update(clean);
    const updated = await ref.get();
    return { id: docId, ...updated.data() };
  } catch (e) { console.error(`updateDocument(${c}/${docId}):`, e.message); throw e; }
};

const deleteDocument = async (c, id) => {
  try { await getCollection(c).doc(id).delete(); return true; }
  catch (e) { console.error(`deleteDocument(${c}/${id}):`, e.message); throw e; }
};

firestore.getAllDocuments = getAllDocuments;
firestore.getDocumentById = getDocumentById;
firestore.queryDocuments = queryDocuments;
firestore.createDocument = createDocument;
firestore.updateDocument = updateDocument;
firestore.deleteDocument = deleteDocument;

module.exports = firestore;
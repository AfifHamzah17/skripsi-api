const { Firestore } = require("@google-cloud/firestore");

// Inisialisasi Firestore
let firestore;

try {
  firestore = new Firestore({
    projectId: "skripsiapi17",
    databaseId: "skripsidb",
  });
  
  console.log("Firestore initialized successfully");
  console.log("Project ID:", firestore.projectId);
  console.log("Database ID:", firestore.databaseId);
  
  // Test koneksi
  firestore.collection("test").limit(1).get()
    .then(() => console.log("Firestore connection test successful"))
    .catch(err => console.error("Firestore connection test failed:", err));
  
} catch (error) {
  console.error("Error initializing Firestore:", error);
  throw error;
}

// Fungsi untuk mendapatkan koleksi
function getCollection(collectionName) {
  console.log(`Accessing collection: ${collectionName}`);
  return firestore.collection(collectionName);
}

// Fungsi untuk mengambil semua dokumen dari koleksi
async function getAllDocuments(collectionName) {
  console.log(`Getting all documents from collection: ${collectionName}`);
  try {
    const collection = getCollection(collectionName);
    const snapshot = await collection.get();
    const documents = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      data.id = doc.id;
      documents.push(data);
    });
    console.log(`Retrieved ${documents.length} documents from ${collectionName}`);
    return documents;
  } catch (error) {
    console.error(`Error getting documents from ${collectionName}:`, error);
    throw error;
  }
}

// Fungsi untuk mengambil dokumen berdasarkan ID
async function getDocumentById(collectionName, id) {
  console.log(`Getting document by ID ${id} from collection ${collectionName}`);
  try {
    const collection = getCollection(collectionName);
    const doc = await collection.doc(id).get();
    if (!doc.exists) {
      console.log(`Document ${id} not found in collection ${collectionName}`);
      return null;
    }
    const data = doc.data();
    data.id = doc.id;
    console.log(`Document ${id} retrieved from ${collectionName}:`, data);
    return data;
  } catch (error) {
    console.error(`Error getting document ${id} from ${collectionName}:`, error);
    throw error;
  }
}

// Fungsi untuk query dengan filter - DIPERBAIKI
async function queryDocuments(collectionName, filters) {
  console.log(`Querying documents from collection ${collectionName} with filters:`, filters);
  try {
    let query = getCollection(collectionName);
    
    // Tambahkan filter satu per satu dengan validasi
    for (const filter of filters) {
      // Validasi nilai filter
      if (filter.value === undefined || filter.value === null) {
        console.log(`Skipping filter with undefined/null value for field: ${filter.field}`);
        continue;
      }
      
      query = query.where(filter.field, filter.operator, filter.value);
    }
    
    const snapshot = await query.get();
    const documents = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      data.id = doc.id;
      documents.push(data);
    });
    console.log(`Query returned ${documents.length} documents from ${collectionName}`);
    return documents;
  } catch (error) {
    console.error(`Error querying documents from ${collectionName}:`, error);
    throw error;
  }
}

// Fungsi untuk membuat dokumen baru
async function createDocument(collectionName, data) {
  console.log(`Creating document in collection ${collectionName} with data:`, data);
  try {
    const docRef = firestore.collection(collectionName).doc();
    const id = docRef.id;
    const documentData = { id, ...data, createdAt: new Date().toISOString() };
    await docRef.set(documentData);
    console.log(`Document ${id} created successfully in ${collectionName}`);
    return { id, ...documentData };
  } catch (error) {
    console.error(`Error creating document in ${collectionName}:`, error);
    throw error;
  }
}

// Fungsi untuk mengupdate dokumen
async function updateDocument(collectionName, docId, data) {
  try {
    console.log(`Updating document in ${collectionName} with ID: ${docId}`, data);
    const docRef = firestore.collection(collectionName).doc(docId);
    const updateData = { ...data, updatedAt: new Date().toISOString() };
    await docRef.update(updateData);
    const updatedDoc = await docRef.get();
    return { id: docId, ...updatedDoc.data() };
  } catch (error) {
    console.error(`Error updating document in ${collectionName}:`, error);
    throw error;
  }
}

// Fungsi untuk menghapus dokumen
async function deleteDocument(collectionName, id) {
  console.log(`Deleting document ${id} from collection ${collectionName}`);
  try {
    await firestore.collection(collectionName).doc(id).delete();
    console.log(`Document ${id} deleted successfully from ${collectionName}`);
    return true;
  } catch (error) {
    console.error(`Error deleting document ${id} from ${collectionName}:`, error);
    throw error;
  }
}

// Attach helper functions to the firestore instance
firestore.getAllDocuments = getAllDocuments;
firestore.getDocumentById = getDocumentById;
firestore.queryDocuments = queryDocuments;
firestore.createDocument = createDocument;
firestore.updateDocument = updateDocument;
firestore.deleteDocument = deleteDocument;

module.exports = firestore;
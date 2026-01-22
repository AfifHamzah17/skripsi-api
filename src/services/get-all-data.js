const { Firestore } = require("@google-cloud/firestore");

async function getAllData() {
  const db = new Firestore({
    projectId: "skripsiapi17",
    databaseId: "skripsidb",
  });

  const predictCollection = db.collection("predictions");

  const allData = await predictCollection.get();
  return allData;
}

module.exports = getAllData;
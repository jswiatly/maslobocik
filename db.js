const { MongoClient } = require("mongodb");

const url = "mongodb://localhost:27017";
const client = new MongoClient(url);
const dbName = "discordDB";
const collectionName = "users";

let connection;

async function connect() {
  if (!connection) {
    await client.connect();
    connection = client.db(dbName);
    await connection.collection(collectionName).createIndex(
      { dcid: 1 },
      { unique: true },
    );
  }
  return connection;
}

async function addUser(user) {
  const db = await connect();
  const collection = db.collection(collectionName);
  const result = await collection.updateOne(
    { dcid: user.dcid },
    { $setOnInsert: user },
    { upsert: true },
  );
  if (result.upsertedCount) console.log(`Dodano usera z id: ${user.dcid}`);
  return result;
}

async function getAllUsers(warunek, opcje = {}) {
  const db = await connect();
  const collection = db.collection(collectionName);
  return await collection
    .find(warunek)
    .sort(opcje.sort || {})
    .limit(opcje.limit || 0)
    .toArray();
}

async function getUser(warunek) {
  const db = await connect();
  const collection = db.collection(collectionName);
  return await collection.findOne(warunek);
}

async function updateUser(user) {
  const db = await connect();
  const collection = db.collection(collectionName);

  const result = await collection.updateOne(
    { dcid: user.dcid },
    { $set: user }
  );

  if (result.matchedCount > 0) {
    console.log(`Zaktualizowano dokument dla dcid: ${user.dcid}`);
  }
  return result;
}

async function changeBalance(userID, amount) {
  const db = await connect();
  const collection = db.collection(collectionName);
  const result = await collection.findOneAndUpdate(
    { dcid: userID },
    [
      {
        $set: {
          balance: {
            $max: [0, { $add: [{ $ifNull: ["$balance", 0] }, amount] }],
          },
        },
      },
    ],
    { upsert: true, returnDocument: "after" },
  );
  return result.balance;
}

async function spendBalance(userID, price) {
  const db = await connect();
  const collection = db.collection(collectionName);
  const result = await collection.findOneAndUpdate(
    { dcid: userID, balance: { $gte: price } },
    { $inc: { balance: -price } },
    { returnDocument: "after" },
  );
  return result ? result.balance : null;
}

async function claimBonus(userID, amount, now, cutoff) {
  const db = await connect();
  const collection = db.collection(collectionName);
  const result = await collection.findOneAndUpdate(
    {
      dcid: userID,
      $or: [
        { lastBonus: { $exists: false } },
        { lastBonus: { $lte: cutoff } },
      ],
    },
    [
      {
        $set: {
          balance: { $add: [{ $ifNull: ["$balance", 0] }, amount] },
          lastBonus: now,
        },
      },
    ],
    { returnDocument: "after" },
  );
  return result;
}

module.exports = {
  getUser,
  addUser,
  updateUser,
  getAllUsers,
  changeBalance,
  spendBalance,
  claimBonus,
};

const db = require("#db");
const { createUser, userSchema } = require("./types");

async function getUser(filter) {
  return db.getUser(filter);
}

async function addUser(user) {
  return db.addUser(userSchema.parse(user));
}

async function ensureUser(dcid) {
  const existingUser = await getUser({ dcid });
  if (existingUser) return existingUser;

  const user = createUser(dcid);
  await addUser(user);
  return user;
}

async function updateUser(user) {
  return db.updateUser(user);
}

async function getAllUsers(filter, options) {
  return db.getAllUsers(filter, options);
}

async function getBalance(userID) {
  const user = await getUser({ dcid: userID });
  return user?.balance ?? 0;
}

async function manageBalance(userID, amount) {
  await ensureUser(userID);
  return db.changeBalance(userID, amount);
}

async function buy(userID, price) {
  if (!Number.isFinite(price) || price <= 0) {
    throw new TypeError("Price must be a positive finite number.");
  }
  await ensureUser(userID);
  return (await db.spendBalance(userID, price)) !== null;
}

async function transfer(senderID, recipientID, amount) {
  if (senderID === recipientID) {
    throw new TypeError("A user cannot transfer money to themselves.");
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new TypeError("Transfer amount must be a positive integer.");
  }

  await Promise.all([ensureUser(senderID), ensureUser(recipientID)]);
  const senderBalance = await db.spendBalance(senderID, amount);
  if (senderBalance === null) return null;

  try {
    const recipientBalance = await db.changeBalance(recipientID, amount);
    return { senderBalance, recipientBalance };
  } catch (error) {
    try {
      await db.changeBalance(senderID, amount);
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "Transfer credit failed and the sender refund also failed.",
      );
    }
    throw error;
  }
}

async function getRank(top) {
  const users = await getAllUsers(
    { balance: { $exists: true } },
    { sort: { balance: -1 }, limit: top },
  );

  return users.map((user) => ({
    id: user.dcid,
    balance: user.balance ?? 0,
  }));
}

async function claimBonus(userID, amount, cooldownSeconds) {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new TypeError("Bonus amount must be a positive finite number.");
  }
  if (!Number.isFinite(cooldownSeconds) || cooldownSeconds < 0) {
    throw new TypeError("Cooldown must be a non-negative finite number.");
  }

  await ensureUser(userID);
  const now = new Date();
  const cutoff = new Date(now.getTime() - cooldownSeconds * 1000);
  return db.claimBonus(userID, amount, now, cutoff);
}


module.exports = {
  getUser,
  addUser,
  ensureUser,
  updateUser,
  getAllUsers,
  getBalance,
  manageBalance,
  buy,
  transfer,
  getRank,
  claimBonus,
};

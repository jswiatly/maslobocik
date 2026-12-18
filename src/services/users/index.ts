import { createUser, userSchema } from "./types";
import userRepository from "./repository";
import type { Document, Filter } from "mongodb";

async function getUser(filter: Filter<Document>) {
  return userRepository.getUser(filter);
}

async function addUser(user: unknown) {
  return userRepository.addUser(userSchema.parse(user));
}

async function ensureUser(dcid: string) {
  const existingUser = await getUser({ dcid });
  if (existingUser) return existingUser;

  const user = createUser(dcid);
  await addUser(user);
  return user;
}

async function updateUser(user: unknown) {
  return userRepository.updateUser(user);
}

async function getAllUsers(filter: Filter<Document>) {
  return userRepository.getAllUsers(filter);
}

async function getBalance(userID: string) {
  const user = await getUser({ dcid: userID });
  return user?.balance ?? 0;
}

async function manageBalance(userID: string, amount: number) {
  await ensureUser(userID);
  return userRepository.changeBalance(userID, amount);
}

async function buy(userID: string, price: number) {
  if (!Number.isFinite(price) || price <= 0) {
    throw new TypeError("Price must be a positive finite number.");
  }
  await ensureUser(userID);
  return (await userRepository.spendBalance(userID, price)) !== null;
}

async function transfer(senderID: string, recipientID: string, amount: number) {
  if (senderID === recipientID) {
    throw new TypeError("A user cannot transfer money to themselves.");
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new TypeError("Transfer amount must be a positive integer.");
  }

  await Promise.all([ensureUser(senderID), ensureUser(recipientID)]);
  const senderBalance = await userRepository.spendBalance(senderID, amount);
  if (senderBalance === null) return null;

  try {
    const recipientBalance = await userRepository.changeBalance(
      recipientID,
      amount,
    );
    return { senderBalance, recipientBalance };
  } catch (error) {
    try {
      await userRepository.changeBalance(senderID, amount);
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "Transfer credit failed and the sender refund also failed.",
      );
    }
    throw error;
  }
}

async function getRank() {
  const users = await getAllUsers({ balance: { $exists: true } });

  return users.map((user) => ({
    id: user.dcid,
    balance: user.balance ?? 0,
  }));
}

async function claimBonus(userID: string) {
  await ensureUser(userID);
  return userRepository.claimBonus(userID);
}

export {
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

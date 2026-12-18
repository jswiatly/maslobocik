import dbClient from "@/config/db";
import { userSchema, type UserEntity } from "./types";
import type { Collection, Db, Document, Filter, MongoClient } from "mongodb";
import { z } from "zod";

const BONUS_AMOUNT = 100;
const BONUS_COOLDOWN_MS = 90 * 1000;

class UserRepository {
  private readonly db: Db;
  private readonly userCollection: Collection<UserEntity>;

  constructor(mongoClient: MongoClient) {
    this.db = mongoClient.db();
    this.userCollection = this.db.collection<UserEntity>("users");
  }

  async addUser(user: unknown) {
    const parsedUser = userSchema.parse(user);
    const result = await this.userCollection.updateOne(
      { dcid: parsedUser.dcid },
      { $setOnInsert: parsedUser },
      { upsert: true },
    );
    if (result.upsertedCount)
      console.log(`Dodano usera z id: ${parsedUser.dcid}`);
    return result;
  }

  async getAllUsers(warunek: Filter<Document>) {
    const result = await this.userCollection.find(warunek).toArray();
    return z.array(userSchema).parse(result);
  }

  async getUser(warunek: Filter<Document>) {
    return await this.userCollection.findOne(warunek);
  }

  async updateUser(user: unknown) {
    const parsedUser = userSchema.parse(user);
    const result = await this.userCollection.updateOne(
      { dcid: parsedUser.dcid },
      { $set: parsedUser },
    );

    if (result.matchedCount > 0) {
      console.log(`Zaktualizowano dokument dla dcid: ${parsedUser.dcid}`);
    }
    return result;
  }

  async changeBalance(userID: string, amount: number) {
    const result = await this.userCollection.findOneAndUpdate(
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
    if (!result) {
      console.log(`Error with changing balance`);
      return;
    }
    return result.balance;
  }

  async spendBalance(userID: string, price: number) {
    const result = await this.userCollection.findOneAndUpdate(
      { dcid: userID, balance: { $gte: price } },
      { $inc: { balance: -price } },
      { returnDocument: "after" },
    );
    return result ? result.balance : null;
  }

  async claimBonus(userID: string) {
    const result = await this.userCollection.findOneAndUpdate(
      {
        dcid: userID,
        $or: [
          { lastBonus: { $exists: false } },
          { lastBonus: { $lte: new Date(Date.now() - BONUS_COOLDOWN_MS) } },
        ],
      },
      [
        {
          $set: {
            balance: { $add: [{ $ifNull: ["$balance", 0] }, BONUS_AMOUNT] },
            lastBonus: new Date(),
          },
        },
      ],
      { returnDocument: "after" },
    );
    return result;
  }
}

const userRepository = new UserRepository(dbClient);

export default userRepository;

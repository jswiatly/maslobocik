import mongoDB from "mongodb";
import { env } from "./env";

function connectToDatabase() {
  const client: mongoDB.MongoClient = new mongoDB.MongoClient(
    env.DB_CONN_STRING,
  );

  const db = client.db();

  console.log(`Successfully connected to database: ${db.databaseName}`);

  return client;
}

const dbClient = connectToDatabase();
export default dbClient;

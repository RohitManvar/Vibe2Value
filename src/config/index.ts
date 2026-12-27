import dotenv from "dotenv";

dotenv.config({ quiet: true });

const connectionString =
  process.env.DB_URL || "postgresql://postgres:postgres@localhost:5433/v2v";
const isLocal = ["localhost", "127.0.0.1"].includes(new URL(connectionString).hostname);

export const DB_CONFIG = {
  connectionString,
  // The Docker database has no TLS; hosted ones require it.
  ssl: isLocal ? false : { rejectUnauthorized: false },
};

export const EMBEDDING_CONFIG = {
  model: process.env.EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2",
  dimensions: parseInt(process.env.EMBEDDING_DIMENSION || "384", 10),
};

export const SERVER_PORT = parseInt(process.env.PORT || "3000", 10);

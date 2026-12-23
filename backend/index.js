import "dotenv/config";

import express from "express"; // ES6
import cors from "cors";
import db from "./db/db.config.js";
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/middleware/error-handler.js";

const app = express(); // req => middleware => res
const PORT = process.env.PORT || 3888;

app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// Allow requests from local dev ports, FRONTEND_URL env, and Vercel deployments
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  ...(process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((url) => url.trim().replace(/\/$/, ""))
    : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith(".vercel.app")
      ) {
        callback(null, true);
      } else {
        callback(new Error(`Not allowed by CORS: ${origin}`));
      }
    },
    credentials: true,
  }),
);

app.get("/", (req, res) => {
  res.send("ChatGPT Clone API is running!");
});

// request start
app.use("/api", mainRouter);

// Final middleware for error handling
app.use(errorHandler);

async function ensureColumnExists(tableName, columnName, columnDefinition) {
  const [cols] = await db.execute(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName],
  );

  if (cols.length === 0) {
    await db.execute(
      `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`,
    );
  }
}

async function ensureTablesExist() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      is_guest BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureColumnExists("users", "name", "VARCHAR(100) NOT NULL DEFAULT 'User'");
  await ensureColumnExists("users", "password_hash", "VARCHAR(255) NOT NULL DEFAULT ''");
  await ensureColumnExists("users", "is_guest", "BOOLEAN NOT NULL DEFAULT FALSE");

  await db.execute(`
    CREATE TABLE IF NOT EXISTS chats (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NULL,
      title VARCHAR(255) NOT NULL DEFAULT 'New chat',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_chats_user_id (user_id)
    )
  `);

  const [userIdCol] = await db.execute(`
    SELECT COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'chats'
      AND COLUMN_NAME = 'user_id'
  `);

  if (userIdCol.length === 0) {
    await db.execute(`
      ALTER TABLE chats
      ADD COLUMN user_id BIGINT UNSIGNED NULL AFTER id,
      ADD INDEX idx_chats_user_id (user_id)
    `);
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS conversations (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      chat_id BIGINT UNSIGNED NOT NULL,
      role ENUM('user', 'assistant') NOT NULL,
      content TEXT NOT NULL,
      token_count INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_conversations_chat
        FOREIGN KEY (chat_id)
        REFERENCES chats(id)
        ON DELETE CASCADE,
      INDEX idx_conversations_chat_id (chat_id)
    )
  `);
}

async function startserver() {
  try {
    const connection = await db.getConnection();
    connection.release(); // Not to hold the connection

    console.log("DB connected!");
    await ensureTablesExist();
    console.log("DB tables verified!");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting server:", error);
    process.exit(1);
  }
}

startserver();

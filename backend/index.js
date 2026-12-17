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

async function startserver() {
  try {
    const connection = await db.getConnection();
    connection.release(); // Not to hold the connection

    console.log("DB connected!");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting server:", error);
    process.exit(1);
  }
}

startserver();

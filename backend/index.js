

import "dotenv/config";

import express from "express"; // ES6
import cors from "cors";
import db from "./db/db.config.js";
import mainRouter from "./src/api/main.routes.js";
 import { errorHandler } from "./src/middleware/error-handler.js";

const app = express(); // req => middleware => res
app.use(express.json());
// app.use(express.urlencoded({extended: true}));

// Allow requests from your frontend port
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
  }),
);
app.get("/", (req, res) => {
  res.send("ChatGPT Clone API is running!");
});
// app.use(
//   cors({
//     origin: process.env.FRONTEND_URL,
//   }),
// );

// request start
app.use("/api", mainRouter);


// Final middleware for error handling
 app.use(errorHandler);

async function startserver() {
  try {
    const connection = await db.getConnection();
    connection.release(); // Not to hold the connection

    console.log("DB connected!");

    app.listen(3888, (err) => {
      if (err) {
        throw err;
      }
      console.log("Server is running on port http://localhost:3888");
    });
  } catch (error) {
    console.log("Error starting server:", error.message);
  }
}
startserver();
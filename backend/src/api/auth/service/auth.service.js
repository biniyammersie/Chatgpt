import bcrypt from "bcryptjs";
import db from "../../../../db/db.config.js";
import { signAuthToken } from "../../../middleware/auth.middleware.js";

export async function registerUserService({ name, email, password }) {
  const trimmedName = (name || "").trim();
  const normalizedEmail = (email || "").trim().toLowerCase();

  if (!trimmedName || !normalizedEmail || !password) {
    const error = new Error("Name, email, and password are required.");
    error.status = 400;
    throw error;
  }

  if (password.length < 6) {
    const error = new Error("Password must be at least 6 characters.");
    error.status = 400;
    throw error;
  }

  const [existing] = await db.execute(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail],
  );

  if (existing.length > 0) {
    const error = new Error("An account with this email already exists.");
    error.status = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [result] = await db.execute(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    [trimmedName, normalizedEmail, passwordHash],
  );

  const user = {
    id: result.insertId,
    name: trimmedName,
    email: normalizedEmail,
  };

  const token = signAuthToken(user);

  return { token, user };
}

export async function loginUserService({ email, password }) {
  const normalizedEmail = (email || "").trim().toLowerCase();

  if (!normalizedEmail || !password) {
    const error = new Error("Email and password are required.");
    error.status = 400;
    throw error;
  }

  const [rows] = await db.execute(
    "SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail],
  );

  const found = rows[0];
  if (!found) {
    const error = new Error("Invalid email or password.");
    error.status = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, found.password_hash);
  if (!isMatch) {
    const error = new Error("Invalid email or password.");
    error.status = 401;
    throw error;
  }

  const user = {
    id: found.id,
    name: found.name,
    email: found.email,
  };

  const token = signAuthToken(user);

  return { token, user };
}

export async function getUserByIdService(userId) {
  const [rows] = await db.execute(
    "SELECT id, name, email FROM users WHERE id = ? LIMIT 1",
    [userId],
  );

  if (!rows[0]) {
    const error = new Error("User not found.");
    error.status = 404;
    throw error;
  }

  return rows[0];
}

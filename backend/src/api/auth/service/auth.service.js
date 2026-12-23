import crypto from "crypto";
import db from "../../../../db/db.config.js";
import { hashPassword, verifyPassword, signToken } from "../../../utils/auth.js";

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    isGuest: Boolean(row.is_guest),
  };
}

function createAuthResponse(user) {
  const token = signToken({
    id: user.id,
    name: user.name,
    email: user.email,
    isGuest: user.isGuest,
  });

  return { token, user };
}

export async function registerUserService({ name, email, password }) {
  const cleanName = (name || "").trim();
  const cleanEmail = (email || "").trim().toLowerCase();

  if (!cleanName) {
    const err = new Error("Name is required.");
    err.status = 400;
    throw err;
  }

  if (!cleanEmail || !cleanEmail.includes("@")) {
    const err = new Error("A valid email is required.");
    err.status = 400;
    throw err;
  }

  if (!password || password.length < 6) {
    const err = new Error("Password must be at least 6 characters.");
    err.status = 400;
    throw err;
  }

  const [existing] = await db.execute(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [cleanEmail],
  );

  if (existing.length > 0) {
    const err = new Error("An account with this email already exists.");
    err.status = 409;
    throw err;
  }

  const passwordHash = hashPassword(password);
  const [result] = await db.execute(
    `INSERT INTO users (name, email, password_hash, is_guest)
     VALUES (?, ?, ?, FALSE)`,
    [cleanName, cleanEmail, passwordHash],
  );

  const user = {
    id: result.insertId,
    name: cleanName,
    email: cleanEmail,
    isGuest: false,
  };

  return createAuthResponse(user);
}

export async function loginUserService({ email, password }) {
  const cleanEmail = (email || "").trim().toLowerCase();

  if (!cleanEmail || !password) {
    const err = new Error("Email and password are required.");
    err.status = 400;
    throw err;
  }

  const [rows] = await db.execute(
    `SELECT id, name, email, password_hash, is_guest
     FROM users
     WHERE email = ? AND is_guest = FALSE
     LIMIT 1`,
    [cleanEmail],
  );

  const userRow = rows[0];
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    const err = new Error("Invalid email or password.");
    err.status = 401;
    throw err;
  }

  return createAuthResponse(formatUser(userRow));
}

export async function createGuestUserService() {
  const guestSuffix = crypto.randomBytes(6).toString("hex");
  const guestEmail = `guest_${guestSuffix}@guest.local`;
  const guestPasswordHash = hashPassword(crypto.randomBytes(16).toString("hex"));

  const [result] = await db.execute(
    `INSERT INTO users (name, email, password_hash, is_guest)
     VALUES (?, ?, ?, TRUE)`,
    ["Guest", guestEmail, guestPasswordHash],
  );

  const user = {
    id: result.insertId,
    name: "Guest",
    email: guestEmail,
    isGuest: true,
  };

  return createAuthResponse(user);
}

export async function getUserByIdService(userId) {
  const [rows] = await db.execute(
    `SELECT id, name, email, is_guest
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [userId],
  );

  if (!rows[0]) {
    const err = new Error("User not found.");
    err.status = 404;
    throw err;
  }

  return formatUser(rows[0]);
}

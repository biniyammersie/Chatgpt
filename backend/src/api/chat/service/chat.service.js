import db from "../../../../db/db.config.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Create a new chat
export async function createChatService(userId) {
  const [result] = await db.execute(
    "INSERT INTO chats (title, user_id) VALUES (?, ?)",
    ["New chat", userId],
  );

  return {
    id: result.insertId,
    title: "New chat",
  };
}

// Get all chats for the logged-in user
export async function listChatsService(userId) {
  const [rows] = await db.execute(
    "SELECT id, title, created_at FROM chats WHERE user_id = ? ORDER BY id DESC",
    [userId],
  );

  return rows;
}

// Delete a chat and its conversations
export async function deleteChatService(chatId, userId) {
  const [chatRows] = await db.execute(
    "SELECT id FROM chats WHERE id = ? AND user_id = ?",
    [chatId, userId],
  );

  if (chatRows.length === 0) {
    const error = new Error("Chat not found");
    error.status = 404;
    throw error;
  }

  await db.execute("DELETE FROM conversations WHERE chat_id = ?", [chatId]);

  await db.execute("DELETE FROM chats WHERE id = ? AND user_id = ?", [
    chatId,
    userId,
  ]);

  return { id: Number(chatId) };
}

// Verify chat ownership
async function assertChatOwnedByUser(chatId, userId) {
  const [chatRows] = await db.execute(
    "SELECT id, title FROM chats WHERE id = ? AND user_id = ? LIMIT 1",
    [chatId, userId],
  );

  if (!chatRows[0]) {
    const error = new Error("Chat not found.");
    error.status = 404;
    throw error;
  }

  return chatRows[0];
}

// Get conversations for one chat
export async function getRecentConversationRows(chatId, userId, limit = 100) {
  await assertChatOwnedByUser(chatId, userId);

  const safeLimit = Math.max(
    1,
    Math.min(Number.parseInt(limit, 10) || 100, 100),
  );

  const [rows] = await db.execute(
    `SELECT id, chat_id, role, content, token_count, created_at
     FROM conversations
     WHERE chat_id = ?
     ORDER BY id DESC
     LIMIT ${safeLimit}`,
    [chatId],
  );

  return rows.reverse();
}

// Get one message by ID
async function getMessageById(messageId) {
  const [rows] = await db.execute(
    `SELECT id, chat_id, role, content, token_count, created_at
     FROM conversations
     WHERE id = ?
     LIMIT 1`,
    [messageId],
  );

  if (!rows[0]) return null;

  return {
    id: rows[0].id,
    chatId: rows[0].chat_id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
}

const FALLBACK_MODELS = [
  GEMINI_MODEL,
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.5-flash-lite",
].filter((model, index, arr) => model && arr.indexOf(model) === index);

function isTemporaryOverloadError(err) {
  const status = err?.status || err?.code;
  const msg = String(err?.message || "");
  return (
    status === 503 ||
    status === 429 ||
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand")
  );
}

// Generate an answer using Gemini with automatic fallback on 503/overload
async function generateAssistantAnswer({ historyRows, question }) {
  const formattedHistory = historyRows.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  let lastError = null;

  for (let i = 0; i < FALLBACK_MODELS.length; i++) {
    const model = FALLBACK_MODELS[i];
    try {
      const chat = geminiClient.chats.create({
        model,
        config: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
        history: formattedHistory,
      });

      const result = await chat.sendMessage({
        message: question,
      });

      const text = result.text;

      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      return {
        text,
        totalToken: result.usageMetadata?.totalTokenCount || 0,
      };
    } catch (err) {
      lastError = err;
      if (isTemporaryOverloadError(err) && i < FALLBACK_MODELS.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        continue;
      }
      break;
    }
  }

  if (isTemporaryOverloadError(lastError)) {
    const friendly = new Error(
      "The AI model is temporarily experiencing high demand. Please try sending your message again in a few seconds.",
    );
    friendly.status = 503;
    throw friendly;
  }

  throw lastError;
}

// Main conversation service
export async function createConversationService(chatId, userId, question) {
  if (!question || !question.trim()) {
    const error = new Error("Question is required.");
    error.status = 400;
    throw error;
  }

  await assertChatOwnedByUser(chatId, userId);

  // Get previous messages
  const historyRows = await getRecentConversationRows(chatId, userId, 10);

  // Save user's question
  const [userResult] = await db.execute(
    `INSERT INTO conversations (chat_id, content, role)
     VALUES (?, ?, ?)`,
    [chatId, question.trim(), "user"],
  );

  // Update chat title when it is the first question
  if (historyRows.length === 0) {
    const title =
      question.trim().length > 40
        ? `${question.trim().slice(0, 40)}...`
        : question.trim();

    await db.execute("UPDATE chats SET title = ? WHERE id = ?", [
      title,
      chatId,
    ]);
  }

  // Generate AI answer
  const assistantAnswer = await generateAssistantAnswer({
    historyRows,
    question: question.trim(),
  });

  // Save assistant response
  const [assistantResult] = await db.execute(
    `INSERT INTO conversations
     (chat_id, content, role, token_count)
     VALUES (?, ?, ?, ?)`,
    [chatId, assistantAnswer.text, "assistant", assistantAnswer.totalToken],
  );

  // Get saved messages
  const userConversation = await getMessageById(userResult.insertId);

  const assistantConversation = await getMessageById(assistantResult.insertId);

  return {
    userConversation,
    assistantConversation,
  };
}

// Update a single message's content
export async function updateConversationService(
  chatId,
  userId,
  messageId,
  content,
) {
  if (!content || !content.trim()) {
    const error = new Error("Message content is required.");
    error.status = 400;
    throw error;
  }

  await assertChatOwnedByUser(chatId, userId);

  const [rows] = await db.execute(
    "SELECT id FROM conversations WHERE id = ? AND chat_id = ? LIMIT 1",
    [messageId, chatId],
  );

  if (!rows[0]) {
    const error = new Error("Message not found.");
    error.status = 404;
    throw error;
  }

  await db.execute(
    "UPDATE conversations SET content = ? WHERE id = ? AND chat_id = ?",
    [content.trim(), messageId, chatId],
  );

  return await getMessageById(messageId);
}

// Delete a single message
export async function deleteConversationService(chatId, userId, messageId) {
  await assertChatOwnedByUser(chatId, userId);

  const [rows] = await db.execute(
    "SELECT id FROM conversations WHERE id = ? AND chat_id = ? LIMIT 1",
    [messageId, chatId],
  );

  if (!rows[0]) {
    const error = new Error("Message not found.");
    error.status = 404;
    throw error;
  }

  await db.execute(
    "DELETE FROM conversations WHERE id = ? AND chat_id = ?",
    [messageId, chatId],
  );

  return { id: Number(messageId), chatId: Number(chatId) };
}

// Search across all chats and messages for the logged-in user
export async function searchChatsService(userId, query) {
  const q = (query || "").trim();
  if (!q) return [];

  const likePattern = `%${q}%`;
  const [rows] = await db.execute(
    `SELECT c.id AS messageId, c.chat_id AS chatId, ch.title AS chatTitle, c.role, c.content, c.created_at AS createdAt
     FROM conversations c
     INNER JOIN chats ch ON ch.id = c.chat_id
     WHERE ch.user_id = ? AND (c.content LIKE ? OR ch.title LIKE ?)
     ORDER BY c.id DESC
     LIMIT 30`,
    [userId, likePattern, likePattern],
  );

  return rows;
}

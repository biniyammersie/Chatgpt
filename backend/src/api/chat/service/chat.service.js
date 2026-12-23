import db from "../../../../db/db.config.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Verify that a chat exists and belongs to the given user
async function verifyChatOwnership(chatId, userId) {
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

// Get all chats for a user
export async function listChatsService(userId) {
  const [rows] = await db.execute(
    "SELECT id, title, created_at FROM chats WHERE user_id = ? ORDER BY id DESC",
    [userId],
  );

  return rows;
}

// Rename a chat
export async function renameChatService(chatId, title, userId) {
  const cleanTitle = (title || "").trim();
  if (!cleanTitle) {
    const error = new Error("Chat title is required.");
    error.status = 400;
    throw error;
  }

  await verifyChatOwnership(chatId, userId);

  await db.execute(
    "UPDATE chats SET title = ? WHERE id = ? AND user_id = ?",
    [cleanTitle.slice(0, 255), chatId, userId],
  );

  return { id: Number(chatId), title: cleanTitle.slice(0, 255) };
}

// Delete a chat and its conversations
export async function deleteChatService(chatId, userId) {
  await verifyChatOwnership(chatId, userId);

  await db.execute("DELETE FROM conversations WHERE chat_id = ?", [chatId]);

  await db.execute("DELETE FROM chats WHERE id = ? AND user_id = ?", [
    chatId,
    userId,
  ]);

  return { id: Number(chatId) };
}

// Get conversations for one chat
export async function getRecentConversationRows(chatId, limit = 100, userId = null) {
  if (userId !== null) {
    await verifyChatOwnership(chatId, userId);
  }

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
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
].filter((model, index, arr) => model && arr.indexOf(model) === index);

function isModelUnavailableOrOverloaded(err) {
  const status = err?.status || err?.code;
  const msg = String(err?.message || "");
  return (
    status === 503 ||
    status === 429 ||
    status === 404 ||
    msg.includes("503") ||
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("no longer available") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand")
  );
}

const MODE_SYSTEM_INSTRUCTIONS = {
  images:
    "You are an expert visual & image-prompt assistant. Help the user craft rich, detailed image generation prompts, visual concepts, color palettes, and clean SVG or Mermaid diagrams when helpful.",
  "deep-research":
    "You are a thorough Deep Research assistant. Provide comprehensive, well-structured, multi-perspective answers with clear headings, key takeaways, trade-offs, and suggested follow-up questions.",
  codex:
    "You are Codex, an expert software engineering assistant. Write clean, production-ready code, explain edge cases clearly, and help debug and architect solutions efficiently.",
};

// Generate an answer using Gemini with automatic fallback on 503/overload
async function generateAssistantAnswer({
  historyRows,
  question,
  mode = "default",
  preferredModel = null,
}) {
  const formattedHistory = historyRows.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  const modelsToTry = [preferredModel, ...FALLBACK_MODELS].filter(
    (model, index, arr) => model && arr.indexOf(model) === index,
  );

  const systemInstruction = MODE_SYSTEM_INSTRUCTIONS[mode];
  const config = {
    temperature: 0.7,
    maxOutputTokens: mode === "deep-research" ? 2048 : 1024,
    ...(systemInstruction ? { systemInstruction } : {}),
  };

  let lastError = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const chat = geminiClient.chats.create({
        model,
        config,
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
      if (isModelUnavailableOrOverloaded(err) && i < modelsToTry.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        continue;
      }
      break;
    }
  }

  if (isModelUnavailableOrOverloaded(lastError)) {
    const friendly = new Error(
      "The AI model is temporarily unavailable or experiencing high demand. Please try sending your message again in a few seconds.",
    );
    friendly.status = 503;
    throw friendly;
  }

  throw lastError;
}

// Main conversation service
export async function createConversationService(
  chatId,
  question,
  userId,
  mode = "default",
  model = null,
) {
  if (!question || !question.trim()) {
    const error = new Error("Question is required.");
    error.status = 400;
    throw error;
  }

  // Check if chat exists and belongs to user
  await verifyChatOwnership(chatId, userId);

  // Get previous messages
  const historyRows = await getRecentConversationRows(chatId, 10);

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
    mode,
    preferredModel: model,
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
export async function updateConversationService(chatId, messageId, content, userId) {
  if (!content || !content.trim()) {
    const error = new Error("Message content is required.");
    error.status = 400;
    throw error;
  }

  await verifyChatOwnership(chatId, userId);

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
export async function deleteConversationService(chatId, messageId, userId) {
  await verifyChatOwnership(chatId, userId);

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

// Regenerate the latest assistant response for the last user message
export async function regenerateConversationService(
  chatId,
  userId,
  mode = "default",
  model = null,
) {
  await verifyChatOwnership(chatId, userId);

  const recentRows = await getRecentConversationRows(chatId, 20);
  if (recentRows.length === 0) {
    const error = new Error("No messages to regenerate.");
    error.status = 400;
    throw error;
  }

  // Find the last user message
  let lastUserIdx = -1;
  for (let i = recentRows.length - 1; i >= 0; i--) {
    if (recentRows[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }

  if (lastUserIdx === -1) {
    const error = new Error("No user prompt found to regenerate.");
    error.status = 400;
    throw error;
  }

  const lastUserMsg = recentRows[lastUserIdx];

  // Delete any assistant messages after the last user message
  await db.execute(
    "DELETE FROM conversations WHERE chat_id = ? AND id > ?",
    [chatId, lastUserMsg.id],
  );

  const historyRows = recentRows.slice(0, lastUserIdx);

  const assistantAnswer = await generateAssistantAnswer({
    historyRows,
    question: lastUserMsg.content,
    mode,
    preferredModel: model,
  });

  const [assistantResult] = await db.execute(
    `INSERT INTO conversations
     (chat_id, content, role, token_count)
     VALUES (?, ?, ?, ?)`,
    [chatId, assistantAnswer.text, "assistant", assistantAnswer.totalToken],
  );

  return await getMessageById(assistantResult.insertId);
}

// Search across all chats and messages for the signed-in user
export async function searchChatsService(query, userId) {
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

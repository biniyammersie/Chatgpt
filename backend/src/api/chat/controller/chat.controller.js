import {
  createConversationService,
  getRecentConversationRows,
  createChatService,
  listChatsService,
  deleteChatService,
  updateConversationService,
  deleteConversationService,
  searchChatsService,
} from "../service/chat.service.js";

// Create a new chat
export async function createChatController(req, res) {
  try {
    const result = await createChatService(req.user.id);

    res.status(201).json({
      success: true,
      message: "Chat created successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Get all chats
export async function listChatsController(req, res) {
  try {
    const result = await listChatsService(req.user.id);

    res.status(200).json({
      success: true,
      message: "Chats fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Delete a chat
export async function deleteChatController(req, res) {
  try {
    const { chatId } = req.params;

    const result = await deleteChatService(chatId, req.user.id);

    res.status(200).json({
      success: true,
      message: "Chat deleted successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Send a question and generate an AI response
export async function createConversationController(req, res) {
  try {
    const { chatId } = req.params;

    // IMPORTANT: frontend sends lowercase question
    const { question } = req.body;

    const result = await createConversationService(chatId, req.user.id, question);

    res.status(201).json({
      success: true,
      message: "Conversation posted successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Get conversations for a specific chat
export async function getConversationsController(req, res) {
  try {
    const { chatId } = req.params;

    const result = await getRecentConversationRows(chatId, req.user.id, 100);

    res.status(200).json({
      success: true,
      message: "Conversations fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Update a message
export async function updateConversationController(req, res) {
  try {
    const { chatId, messageId } = req.params;
    const { content } = req.body;

    const result = await updateConversationService(
      chatId,
      req.user.id,
      messageId,
      content,
    );

    res.status(200).json({
      success: true,
      message: "Message updated successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Delete a message
export async function deleteConversationController(req, res) {
  try {
    const { chatId, messageId } = req.params;

    const result = await deleteConversationService(
      chatId,
      req.user.id,
      messageId,
    );

    res.status(200).json({
      success: true,
      message: "Message deleted successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

// Search chats and messages
export async function searchChatsController(req, res) {
  try {
    const { q } = req.query;

    const result = await searchChatsService(req.user.id, q);

    res.status(200).json({
      success: true,
      message: "Search completed successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}
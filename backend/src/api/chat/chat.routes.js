

import express from "express";

import {
  createConversationController,
  getConversationsController,
  createChatController,
  listChatsController,
  renameChatController,
  deleteChatController,
  updateConversationController,
  deleteConversationController,
  regenerateConversationController,
  searchChatsController,
} from "./controller/chat.controller.js";

const chatRouter = express.Router();

chatRouter.get("/", listChatsController);
chatRouter.get("/search", searchChatsController);
chatRouter.post("/", createChatController);

chatRouter.patch("/:chatId", renameChatController);
chatRouter.delete("/:chatId", deleteChatController);

chatRouter.get("/:chatId/conversations", getConversationsController);
chatRouter.post("/:chatId/conversations", createConversationController);
chatRouter.post("/:chatId/regenerate", regenerateConversationController);
chatRouter.patch("/:chatId/conversations/:messageId", updateConversationController);
chatRouter.delete("/:chatId/conversations/:messageId", deleteConversationController);

export default chatRouter;


import express from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";

import {
  createConversationController,
  getConversationsController,
  createChatController,
  listChatsController,
  deleteChatController,
  updateConversationController,
  deleteConversationController,
  searchChatsController,
} from "./controller/chat.controller.js";

const chatRouter = express.Router();

chatRouter.use(requireAuth);

chatRouter.get("/", listChatsController);
chatRouter.get("/search", searchChatsController);
chatRouter.post("/", createChatController);

chatRouter.delete("/:chatId", deleteChatController);

chatRouter.get("/:chatId/conversations", getConversationsController);
chatRouter.post("/:chatId/conversations", createConversationController);
chatRouter.patch("/:chatId/conversations/:messageId", updateConversationController);
chatRouter.delete("/:chatId/conversations/:messageId", deleteConversationController);

export default chatRouter;
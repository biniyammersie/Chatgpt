import express from 'express';
import authRouter from './auth/auth.routes.js';
import chatRouter from './chat/chat.routes.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const mainRouter = express.Router();

// api/auth
mainRouter.use("/auth", authRouter);

// api/chat (protected: each user only sees their own chats)
mainRouter.use("/chat", requireAuth, chatRouter);

export default mainRouter;
import express from 'express';
import chatRouter from './chat/chat.routes.js';

const mainRouter=express.Router();

// if api/chat --> will go through this
// mainRouter.use("/chat", (req, res)=>{
// res.send('chat api');
// });

// api/chat
mainRouter.use("/chat", chatRouter);

// api/admin
// mainRouter.use("/admin", adminRouter);

export default mainRouter
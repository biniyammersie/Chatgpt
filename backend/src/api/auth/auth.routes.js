import express from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  registerController,
  loginController,
  guestLoginController,
  meController,
} from "./controller/auth.controller.js";

const authRouter = express.Router();

authRouter.post("/register", registerController);
authRouter.post("/login", loginController);
authRouter.post("/guest", guestLoginController);
authRouter.get("/me", requireAuth, meController);

export default authRouter;

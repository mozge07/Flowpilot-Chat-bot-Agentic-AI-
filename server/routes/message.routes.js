import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";

import {
  createMessageController,
  getConversationMessagesController,
} from "../controllers/message.controller.js";

const router = express.Router();

router.post("/", authMiddleware, createMessageController);
router.get("/:conversationId", authMiddleware, getConversationMessagesController);

export default router;

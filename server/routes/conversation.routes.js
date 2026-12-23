import { authMiddleware } from "../middleware/auth.middleware.js";
import express from "express";

import {
  createConversationController,
  getAllConversationsController,
} from "../controllers/conversation.controller.js";

const router = express.Router();

router.post("/", authMiddleware, createConversationController);
router.get("/", authMiddleware, getAllConversationsController);

export default router;

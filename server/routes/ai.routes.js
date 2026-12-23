import express from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { chatController } from "../controllers/ai.controller.js";

const router = express.Router();

router.post("/chat", authMiddleware, chatController);

export default router;

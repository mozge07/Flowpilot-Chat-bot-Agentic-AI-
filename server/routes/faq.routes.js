import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";

import {
  createFaqController,
  getAllFaqsController,
  getFaqByIdController,
  updateFaqController,
  deleteFaqController
} from "../controllers/faq.controller.js";

const router = express.Router();

router.post("/", authMiddleware, createFaqController);
router.get("/", authMiddleware, getAllFaqsController);
router.get("/:faqId", authMiddleware, getFaqByIdController);
router.put("/:faqId", authMiddleware, updateFaqController);
router.delete("/:faqId", authMiddleware, deleteFaqController);

export default router;
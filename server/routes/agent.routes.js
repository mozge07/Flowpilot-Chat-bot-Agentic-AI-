import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { 
    createAgentController, 
    getAllAgentController,
    getAgentByIdController,
    updateAgentController,
    deleteAgentController
} from "../controllers/agent.controller.js";

const router = express.Router();

router.post("/", authMiddleware, createAgentController);
router.get("/", authMiddleware, getAllAgentController);
router.get("/:agentId", authMiddleware, getAgentByIdController);
router.put("/:agentId", authMiddleware, updateAgentController);
router.delete("/:agentId", authMiddleware, deleteAgentController);

export default router;
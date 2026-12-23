import mongoose from "mongoose";
import Agent from "../models/agent.model.js";
import Conversation from "../models/conversation.model.js";

// Create a new conversation
export const createConversationController = async (req, res) => {
  try {

    const { agentId } = req.body;

    if (!agentId || !mongoose.Types.ObjectId.isValid(agentId)) {
      return res.status(400).json({
        success: false,
        message: "Valid agentId is required",
      });
    }

    const agent = await Agent.findById({
      _id: agentId,
      companyId: req.user.companyId,
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    const conversation = await Conversation.create({
      companyId: req.user.companyId,
      agentId: agent._id,
    });

    res.status(201).json({
      success: true,
      message: "Conversation created successfully",
      conversation,
    });
  } catch (error) {
    console.error("Create Conversation Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create conversation",
    });
  }
};

// Get all conversations
export const getAllConversationsController = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      companyId: req.user.companyId,
    })
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Get Conversations Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve conversations",
    });
  }
};

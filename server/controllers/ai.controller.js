import mongoose from "mongoose";
import Agent from "../models/agent.model.js";
import { supportAgent } from "../services/ai.agent.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";

export const chatController = async (req, res) => {
  try {
    const { conversationId, message } = req.body;

    if (!conversationId || !message || typeof message !== "string") {
      return res.status(400).json({
        success: false,
        message: "conversationId and message are required.",
      });
    }

    if (!mongoose.isValidObjectId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      companyId: req.user.companyId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const agent = await Agent.findOne({
      _id: conversation.agentId,
      companyId: req.user.companyId,
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
    }

    if (agent.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "This AI agent is not active.",
      });
    }

    if (!agent.selectedFaqs || agent.selectedFaqs.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This agent has no selected FAQs.",
      });
    }

    const previousMessages = await Message.find({
      conversationId: conversation._id,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    previousMessages.reverse();

    const agentMessages = [
      ...previousMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user",
        content: message,
      },
    ];

    const result = await supportAgent.invoke(
      {
        messages: agentMessages,
      },
      {
        context: {
          companyId: req.user.companyId.toString(),
          selectedFaqs: agent.selectedFaqs,
        },
      }
    );

    const faqSearchFailed = result.messages.some(
  (msg) =>
    msg.type === "tool" &&
    msg.content === "FAQ_SEARCH_ERROR"
);

if (faqSearchFailed) {
  throw new Error("FAQ search failed. Unable to process request.");
}

    const lastMessage = result.messages.at(-1);

    const assistantReply = 
    typeof lastMessage?.content === "string"
      ? lastMessage.content
      : Array.isArray(lastMessage?.content)
        ? lastMessage.content
          .filter(
            (block) => block.type === "text" && typeof block.text === "string"
          )
          .map((block) => block.text)
          .join("\n")
        : "";
    
    if (!assistantReply.trim()) {
      throw new Error("AI returned an empty or invalid response.");
    }

    await Message.insertMany([
      {
        conversationId: conversation._id,
        role: "user",
        content: message,
      },
      {
        conversationId: conversation._id,
        role: "assistant",
        content: assistantReply,
      },
    ]);

    conversation.updatedAt = new Date();
    await conversation.save();

    res.status(200).json({
      success: true,
      reply: assistantReply,
    });

  } catch (error) {
    console.error("AI agent error:", error.message);

    res.status(500).json({
      success: false,
      message: "The AI agent could not process your request.",
    });
  }
};

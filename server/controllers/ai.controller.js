
import mongoose from "mongoose";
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

    const previousMessages = await Message.find({ conversationId, })
      .sort({ createdAt: 1 })
      .lean();

    await Message.create({
      conversationId,
      role: "user",
      content: message,
    });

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
        },
      }
    );

    const lastMessage = result.messages.at(-1);

    const assistantReply =
      typeof lastMessage.content === "string"
        ? lastMessage.content
        : lastMessage.content
            .filter((block) => block.type === "text")
            .map((block) => block.text)
            .join("\n");

    await Message.create({
      conversationId,
      role: "assistant",
      content: assistantReply,
    });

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

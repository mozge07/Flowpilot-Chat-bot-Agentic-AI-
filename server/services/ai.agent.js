import "dotenv/config";
import { createAgent } from "langchain";
import {z} from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { searchFaq } from "../tools/faq.tools.js";
import { BaseCallbackHandler } from "@langchain/core/callbacks/base";

const timingHandler = BaseCallbackHandler.fromMethods({
  handleLLMStart() {
    this.startTime = Date.now();
    console.log("Gemini model call started");
  },

  handleLLMEnd() {
    console.log(
      "Gemini model call completed:",
      Date.now() - this.startTime,
      "ms"
    );
  },

  handleLLMError(error) {
    console.error("Gemini model error:", error.message);
  },
});

const model = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2,
  callbacks: [timingHandler],
});

const contextSchema = z.object({
  companyId: z.string(),
});

export const supportAgent = createAgent({
  model,
  tools: [searchFaq],
  contextSchema,
  systemPrompt: `
    You are FlowPilot, a customer support agent.
    Use the search_faq tool whenever the customer asks
    about company-specific information, policies, business hours,
    account support, passwords, or subscriptions.
    Answer clearly using the tool results.
    Never invent company policies or FAQ answers.
    If no answer is found, direct the customer to contact support.
  `
});
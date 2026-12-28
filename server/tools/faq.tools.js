import { tool } from "langchain";
import { z } from "zod";
import mongoose from "mongoose";

import { generateEmbedding } from "../services/embedding.service.js";
import { searchSimilarFaqs } from "../services/vectorSearch.service.js";

export const searchFaq = tool(
  async ({ query }, runtime) => {
    try {
      const companyId = runtime.context?.companyId;

      if (!mongoose.isValidObjectId(companyId)) {
        throw new Error("Valid company context is required.");
      }

      console.log("FAQ Search Query:", query);

      // Generate embedding for customer's question
      const embeddingStart = Date.now();

      const queryEmbedding = await generateEmbedding(query);

      console.log(
        "FAQ Embedding Generated in",
        Date.now() - embeddingStart,
        "ms"
      );

      if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== 768) {
        throw new Error("Invalid query embedding dimensions.");
      }

      // Search FAQs belonging to the authenticated company
      const searchStart = Date.now();

      const results = await searchSimilarFaqs(
        queryEmbedding,
        companyId
      );

      console.log(
        "FAQ Search Completed in",
        Date.now() - searchStart,
        "ms"
      );

      console.log("FAQ Results Found:", results.length);
      console.log("FAQ Search Results:", JSON.stringify(results, null, 2));

      if (results.length === 0) {
        return "No matching FAQ found. Tell the customer to contact support.";
      }

      return JSON.stringify(results);
    } catch (error) {
      console.error("FAQ Search Error:", error);

      return "FAQ_SEARCH_ERROR";
    }
  },
  {
    name: "search_faq",
    description:
      "Search company-specific FAQs using semantic similarity for business information, policies, business hours, account support, passwords, subscriptions, refunds, and account settings.",
    schema: z.object({
      query: z.string()
        .min(1)
        .describe("The customer's question to search for."),
    }),
  }
);

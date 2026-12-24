import mongoose from "mongoose";
import FAQ from "../models/faq.model.js";

export async function searchSimilarFaqs(queryEmbedding, companyId) {
  const results = await FAQ.aggregate([
    {
      $vectorSearch: {
        index: "faq_vector_index",
        path: "embedding",
        queryVector: queryEmbedding,
        numCandidates: 100,
        limit: 3,
        filter: { companyId: new mongoose.Types.ObjectId(companyId) },
      },
    },
    {
      $project: {
        question: 1,
        answer: 1,
        category: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  return results;
}

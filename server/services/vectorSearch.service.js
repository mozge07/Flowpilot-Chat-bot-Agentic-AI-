import mongoose from "mongoose";
import FAQ from "../models/faq.model.js";

export async function searchSimilarFaqs(queryEmbedding, companyId, selectedFaqs) {
  const results = await FAQ.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        path: "embedding",
        queryVector: queryEmbedding,
        numCandidates: 100,
        limit: 3,
        filter: { 
          companyId: new mongoose.Types.ObjectId(companyId),
          _id: {
            $in: selectedFaqs.map(id => new mongoose.Types.ObjectId(id)),
          },
         },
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

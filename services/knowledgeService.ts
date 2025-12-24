import { KnowledgeSource, IKnowledgeSource } from "../models/KnowledgeSource";
import { generateEmbeddings } from "./openaiService";
import { logger } from "../utils/logger";

/**
 * Chunk text into smaller pieces for embedding
 */
export const chunkText = (text: string, chunkSize: number = 1000, overlap: number = 200): string[] => {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end));
    start = end - overlap;
  }

  return chunks;
};

/**
 * Process and embed knowledge source content
 */
export const processKnowledgeSource = async (
  knowledgeSource: IKnowledgeSource
): Promise<void> => {
  try {
    knowledgeSource.status = "processing";
    await knowledgeSource.save();

    // Extract text from content chunks
    const texts = knowledgeSource.contentChunks.map((chunk) => chunk.content);

    if (texts.length === 0) {
      throw new Error("No content chunks to process");
    }

    // Generate embeddings
    logger.info(`Generating embeddings for ${texts.length} chunks...`);
    const embeddings = await generateEmbeddings(texts);

    // Update chunks with embeddings
    knowledgeSource.contentChunks = knowledgeSource.contentChunks.map(
      (chunk, index) => ({
        ...chunk,
        embedding: embeddings[index],
      })
    );

    knowledgeSource.status = "completed";
    await knowledgeSource.save();

    logger.info(`Knowledge source processed: ${knowledgeSource._id}`);
  } catch (error) {
    logger.error(`Process knowledge source error: ${error}`);
    knowledgeSource.status = "failed";
    knowledgeSource.errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    await knowledgeSource.save();
    throw error;
  }
};

/**
 * Search for relevant content using vector similarity
 * This is a placeholder - in production, use Pinecone or MongoDB Atlas Vector Search
 */
export const searchRelevantContent = async (
  chatbotId: string,
  queryEmbedding: number[],
  limit: number = 5
): Promise<Array<{ content: string; metadata?: any }>> => {
  try {
    // Get all completed knowledge sources for this chatbot
    const knowledgeSources = await KnowledgeSource.find({
      chatbotId,
      status: "completed",
    });

    // Simple cosine similarity search (replace with proper vector DB in production)
    const results: Array<{ content: string; score: number; metadata?: any }> = [];

    for (const source of knowledgeSources) {
      for (const chunk of source.contentChunks) {
        if (chunk.embedding && chunk.embedding.length > 0) {
          const similarity = cosineSimilarity(queryEmbedding, chunk.embedding);
          results.push({
            content: chunk.content,
            score: similarity,
            metadata: chunk.metadata,
          });
        }
      }
    }

    // Sort by similarity and return top results
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, limit).map(({ score, ...rest }) => rest);
  } catch (error) {
    logger.error(`Search relevant content error: ${error}`);
    return [];
  }
};

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}


import OpenAI from "openai";
import { logger } from "../utils/logger";

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  logger.warn("OPENAI_API_KEY not configured. OpenAI features will be disabled.");
}

const openai = apiKey ? new OpenAI({ apiKey }) : null;

/**
 * Generate embeddings for text chunks
 */
export const generateEmbeddings = async (
  texts: string[]
): Promise<number[][]> => {
  if (!openai) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: texts,
    });

    return response.data.map((item) => item.embedding);
  } catch (error) {
    logger.error(`OpenAI embedding error: ${error}`);
    throw error;
  }
};

/**
 * Generate a single embedding
 */
export const generateEmbedding = async (text: string): Promise<number[]> => {
  const embeddings = await generateEmbeddings([text]);
  return embeddings[0];
};

/**
 * Generate chat completion with RAG context
 */
export const generateChatResponse = async (
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  context?: string
): Promise<string> => {
  if (!openai) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const systemMessage = context
      ? `You are a helpful AI assistant. Use the following context to answer questions accurately. If the context doesn't contain the answer, say so politely.\n\nContext:\n${context}`
      : "You are a helpful AI assistant.";

    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: systemMessage },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    return response.choices[0]?.message?.content || "I apologize, but I couldn't generate a response.";
  } catch (error) {
    logger.error(`OpenAI chat error: ${error}`);
    throw error;
  }
};

/**
 * Stream chat completion (for real-time responses)
 */
export const streamChatResponse = async function* (
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  context?: string
): AsyncGenerator<string, void, unknown> {
  if (!openai) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const systemMessage = context
      ? `You are a helpful AI assistant. Use the following context to answer questions accurately. If the context doesn't contain the answer, say so politely.\n\nContext:\n${context}`
      : "You are a helpful AI assistant.";

    const stream = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: systemMessage },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 1000,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    logger.error(`OpenAI stream error: ${error}`);
    throw error;
  }
};


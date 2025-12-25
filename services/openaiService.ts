import OpenAI from "openai";
import { logger } from "../utils/logger";

// Lazy initialization to ensure dotenv has loaded
let openai: OpenAI | null = null;
let initialized = false;

const initializeOpenAI = () => {
  if (initialized) {
    return openai;
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    logger.warn("OPENAI_API_KEY not configured. OpenAI features will be disabled.");
    openai = null;
  } else {
    openai = new OpenAI({ apiKey });
    logger.info("OpenAI client initialized successfully");
  }

  initialized = true;
  return openai;
};

// Initialize on first access
const getOpenAI = () => {
  if (!initialized) {
    initializeOpenAI();
  }
  return openai;
};

/**
 * Generate embeddings for text chunks
 */
export const generateEmbeddings = async (
  texts: string[]
): Promise<number[][]> => {
  const client = getOpenAI();
  if (!client) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const response = await client.embeddings.create({
      model: "text-embedding-3-small",
      input: texts,
    });

    return response.data.map((item) => item.embedding);
  } catch (error: any) {
    logger.error(`OpenAI embedding error: ${error.message || error}`);
    // Re-throw with more context
    const enhancedError = new Error(error.message || "OpenAI API error");
    (enhancedError as any).status = error.status;
    (enhancedError as any).code = error.code;
    throw enhancedError;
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
  const client = getOpenAI();
  if (!client) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const systemMessage = context
      ? `You are a helpful AI assistant. Use the following context to answer questions accurately. If the context doesn't contain the answer, say so politely.\n\nContext:\n${context}`
      : "You are a helpful AI assistant.";

    const response = await client.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: systemMessage },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    return response.choices[0]?.message?.content || "I apologize, but I couldn't generate a response.";
  } catch (error: any) {
    logger.error(`OpenAI chat error: ${error.message || error}`);
    // Re-throw with more context
    const enhancedError = new Error(error.message || "OpenAI API error");
    (enhancedError as any).status = error.status;
    (enhancedError as any).code = error.code;
    throw enhancedError;
  }
};

/**
 * Stream chat completion (for real-time responses)
 */
export const streamChatResponse = async function* (
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  context?: string
): AsyncGenerator<string, void, unknown> {
  const client = getOpenAI();
  if (!client) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const systemMessage = context
      ? `You are a helpful AI assistant. Use the following context to answer questions accurately. If the context doesn't contain the answer, say so politely.\n\nContext:\n${context}`
      : "You are a helpful AI assistant.";

    const stream = await client.chat.completions.create({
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
  } catch (error: any) {
    logger.error(`OpenAI stream error: ${error.message || error}`);
    logger.error(`Error details: status=${error.status}, code=${error.code}, type=${error.type}`);
    
    // Re-throw with more context
    const enhancedError = new Error(error.message || "OpenAI API error");
    (enhancedError as any).status = error.status;
    (enhancedError as any).code = error.code;
    (enhancedError as any).type = error.type;
    throw enhancedError;
  }
};


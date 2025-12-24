import { v4 as uuidv4 } from "uuid";

/**
 * Generate a unique embed code for a chatbot
 * Format: cb_{uuid}
 */
export const generateEmbedCode = (): string => {
  return `cb_${uuidv4().replace(/-/g, "")}`;
};


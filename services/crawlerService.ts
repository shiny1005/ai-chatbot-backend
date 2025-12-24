import { chunkText } from "./knowledgeService";
import { logger } from "../utils/logger";

/**
 * Simple website crawler placeholder
 * In production, integrate with firecrawl.dev or use a proper crawler like Puppeteer
 */
export const crawlWebsite = async (
  url: string
): Promise<Array<{ content: string; metadata?: { pageTitle?: string; url?: string; chunkIndex?: number } }>> => {
  try {
    logger.info(`Crawling website: ${url}`);

    // Placeholder: In production, use firecrawl.dev API or Puppeteer
    // For now, return a simple fetch-based crawler
    
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AI-Chatbot-Bot/1.0)",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
    }

    const html = await response.text();
    
    // Simple HTML text extraction (replace with proper HTML parser in production)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Extract title if available
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : undefined;

    // Chunk the content
    const chunks = chunkText(textContent, 1000, 200);

    logger.info(`Crawled ${url}: ${chunks.length} chunks extracted`);

    return chunks.map((chunk, index) => ({
      content: chunk,
      metadata: {
        pageTitle: title,
        url,
        chunkIndex: index,
      },
    }));
  } catch (error) {
    logger.error(`Crawl website error: ${error}`);
    throw error;
  }
};

/**
 * Validate URL
 */
export const validateUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === "http:" || urlObj.protocol === "https:";
  } catch {
    return false;
  }
};


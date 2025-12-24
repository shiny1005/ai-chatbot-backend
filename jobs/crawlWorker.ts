import { Worker, Job } from "bullmq";
import Redis from "ioredis";
import { KnowledgeSource } from "../models/KnowledgeSource";
import { crawlWebsite } from "../services/crawlerService";
import { processKnowledgeSource } from "../services/knowledgeService";
import { logger } from "../utils/logger";

const redisHost = process.env.REDIS_HOST || "localhost";
const redisPort = parseInt(process.env.REDIS_PORT || "6379", 10);
const redisPassword = process.env.REDIS_PASSWORD || undefined;

// Create Redis connection with error handling
// BullMQ requires maxRetriesPerRequest to be null for blocking operations
const connection = new Redis({
  host: redisHost,
  port: redisPort,
  password: redisPassword,
  maxRetriesPerRequest: null, // Required by BullMQ for blocking operations
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    if (times > 10) {
      logger.warn("Redis worker connection failed after multiple attempts. Worker will be disabled.");
      return null; // Stop retrying after 10 attempts
    }
    return delay;
  },
  enableReadyCheck: false,
  lazyConnect: true, // Connect lazily to avoid immediate connection errors
});

// Add error handlers to prevent unhandled errors
connection.on("error", (error) => {
  logger.warn(`Redis worker connection error: ${error.message}. Worker will be disabled.`);
});

connection.on("connect", () => {
  logger.info("✅ Redis worker connected");
});

connection.on("ready", () => {
  logger.info("✅ Redis worker ready");
});

connection.on("close", () => {
  logger.warn("Redis worker connection closed");
});

connection.on("end", () => {
  logger.warn("Redis worker connection ended");
});

/**
 * Worker to process crawl jobs
 * Note: Worker will only function if Redis is available
 */
let crawlWorker: Worker | null = null;

try {
  crawlWorker = new Worker(
    "crawl",
    async (job: Job) => {
    const { knowledgeSourceId, url } = job.data;

    logger.info(`Processing crawl job: ${knowledgeSourceId} for ${url}`);

    try {
      // Get knowledge source
      const knowledgeSource = await KnowledgeSource.findById(knowledgeSourceId);
      if (!knowledgeSource) {
        throw new Error(`Knowledge source not found: ${knowledgeSourceId}`);
      }

      // Crawl the website
      const chunks = await crawlWebsite(url);

      // Update knowledge source with crawled content
      knowledgeSource.contentChunks = chunks.map((chunk) => ({
        content: chunk.content,
        metadata: chunk.metadata,
      }));

      await knowledgeSource.save();

      // Process and embed the content
      await processKnowledgeSource(knowledgeSource);

      logger.info(`Crawl job completed: ${knowledgeSourceId}`);
      return { success: true, chunksProcessed: chunks.length };
    } catch (error) {
      logger.error(`Crawl job failed: ${knowledgeSourceId} - ${error}`);
      
      // Update knowledge source status
      const knowledgeSource = await KnowledgeSource.findById(knowledgeSourceId);
      if (knowledgeSource) {
        knowledgeSource.status = "failed";
        knowledgeSource.errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        await knowledgeSource.save();
      }

      throw error;
    }
  },
    {
      connection,
      concurrency: 5, // Process up to 5 jobs concurrently
    }
  );

  if (crawlWorker) {
    crawlWorker.on("completed", (job) => {
      logger.info(`Crawl job ${job.id} completed`);
    });

    crawlWorker.on("failed", (job, err) => {
      logger.error(`Crawl job ${job?.id} failed: ${err.message}`);
    });

    crawlWorker.on("error", (error) => {
      logger.error(`Crawl worker error: ${error.message}`);
    });

    // Handle worker connection errors gracefully
    crawlWorker.on("closed", () => {
      logger.warn("Crawl worker closed");
    });

    logger.info("✅ Crawl worker initialized");
  }
} catch (error: any) {
  logger.warn(`Failed to initialize crawl worker: ${error?.message || error}. Background jobs will be disabled.`);
}

export { crawlWorker };


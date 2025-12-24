import { Queue } from "bullmq";
import Redis from "ioredis";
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
      logger.warn("Redis connection failed after multiple attempts. Background jobs will be disabled.");
      return null; // Stop retrying after 10 attempts
    }
    return delay;
  },
  enableReadyCheck: false,
  lazyConnect: true, // Connect lazily to avoid immediate connection errors
});

// Add error handlers to prevent unhandled errors
connection.on("error", (error) => {
  logger.warn(`Redis connection error: ${error.message}. Background jobs will be disabled.`);
});

connection.on("connect", () => {
  logger.info("✅ Redis connected for BullMQ");
});

connection.on("ready", () => {
  logger.info("✅ Redis ready for BullMQ");
});

connection.on("close", () => {
  logger.warn("Redis connection closed");
});

connection.on("end", () => {
  logger.warn("Redis connection ended");
});

// Create BullMQ queue for crawling jobs
export const crawlQueue = new Queue("crawl", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
      count: 100,
    },
    removeOnFail: {
      age: 86400, // Keep failed jobs for 24 hours
    },
  },
});

export interface CrawlJobData {
  knowledgeSourceId: string;
  url: string;
}

/**
 * Add a crawl job to the queue
 */
export const addCrawlJob = async (data: CrawlJobData): Promise<void> => {
  try {
    await crawlQueue.add("crawl-website", data, {
      jobId: `crawl-${data.knowledgeSourceId}`,
    });
    logger.info(`Crawl job added: ${data.knowledgeSourceId}`);
  } catch (error) {
    logger.error(`Failed to add crawl job: ${error}`);
    throw error;
  }
};


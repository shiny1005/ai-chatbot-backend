// Load environment variables FIRST before any other imports
import dotenv from "dotenv";
dotenv.config();

import express, { Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import { connectDatabase } from "./config/database";
import { logger } from "./utils/logger";
import { errorHandler } from "./middleware/errorHandler";
import { apiLimiter } from "./middleware/rateLimiter";

// Routes
import authRoutes from "./routes/authRoutes";
import chatbotRoutes from "./routes/chatbotRoutes";
import knowledgeRoutes from "./routes/knowledgeRoutes";
import widgetRoutes from "./routes/widgetRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import uploadRoutes from "./routes/uploadRoutes";

// WebSocket handlers
import { setupChatHandlers } from "./websockets/chatHandler";

// Background workers - imported at module level (errors handled internally)
import "./jobs/crawlWorker";

// Initialize default chatbot
import { initDefaultChatbot } from "./utils/initDefaultChatbot";
import fs from "fs";
import path from "path";

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.IO with Redis adapter for scaling
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
});

// Setup Redis adapter for Socket.IO (for multi-instance scaling)
const redisHost = process.env.REDIS_HOST || "localhost";
const redisPort = parseInt(process.env.REDIS_PORT || "6379", 10);
const redisPassword = process.env.REDIS_PASSWORD || undefined;

// Try to setup Redis adapter asynchronously, but don't fail if Redis is unavailable
// Socket.IO will work in single-instance mode if Redis is not available
// Note: We don't set the adapter here - Socket.IO works fine without Redis adapter
// The adapter is only needed for multi-instance scaling
logger.info("Socket.IO initialized (will use single-instance mode without Redis adapter)");

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Rate limiting
app.use("/api", apiLimiter);

// Health check
app.get("/", (_req, res) => {
  res.json({
    message: "AI Chatbot Backend API",
    version: "1.0.0",
    status: "running",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/chatbots", chatbotRoutes);
app.use("/api/chatbots/:chatbotId/knowledge", knowledgeRoutes);
app.use("/api/chatbots/:chatbotId/analytics", analyticsRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/uploads", express.static("uploads")); // Serve uploaded files
app.use("/widget", widgetRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: "Route not found",
    },
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Setup WebSocket handlers
setupChatHandlers(io);

// Start server
const startServer = async (): Promise<void> => {
  try {
    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
      logger.info("✅ Created uploads directory");
    }

    // Connect to MongoDB
    await connectDatabase();

    // Initialize default demo chatbot
    await initDefaultChatbot();

    // Start HTTP server
    httpServer.listen(PORT, () => {
      logger.info(`🚀 Server is running on http://localhost:${PORT}`);
      logger.info(`📝 Environment: ${process.env.NODE_ENV || "development"}`);
      logger.info(`🔌 WebSocket server ready`);
    });
  } catch (error) {
    logger.error(`Failed to start server: ${error}`);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on("unhandledRejection", (err: Error) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  logger.error(err.stack);
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (err: Error) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  logger.error(err.stack);
  process.exit(1);
});

startServer();


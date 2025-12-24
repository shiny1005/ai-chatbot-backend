import express from "express";
import {
  getChatbotAnalytics,
  getConversations,
} from "../controllers/analyticsController";
import { authenticate } from "../middleware/auth";

const router = express.Router({ mergeParams: true });

// All routes require authentication
router.use(authenticate);

router.get("/", getChatbotAnalytics);
router.get("/conversations", getConversations);

export default router;


import express from "express";
import {
  createChatbot,
  getChatbots,
  getChatbot,
  updateChatbot,
  deleteChatbot,
  getDefaultChatbot,
} from "../controllers/chatbotController";
import { authenticate } from "../middleware/auth";
import { validate } from "../utils/validation";
import {
  createChatbotSchema,
  updateChatbotSchema,
} from "../utils/validation";

const router = express.Router();

// Public route for default demo chatbot
router.get("/default", getDefaultChatbot);

// All other routes require authentication
router.use(authenticate);

router.post("/", validate(createChatbotSchema), createChatbot);
router.get("/", getChatbots);
router.get("/:id", getChatbot);
router.patch("/:id", validate(updateChatbotSchema), updateChatbot);
router.delete("/:id", deleteChatbot);

export default router;


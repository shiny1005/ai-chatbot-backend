import express from "express";
import { getWidgetScript } from "../controllers/widgetController";

const router = express.Router();

// Public route - no authentication required
router.get("/script/:chatbotId.js", getWidgetScript);

export default router;


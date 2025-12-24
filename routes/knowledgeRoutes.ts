import express from "express";
import {
  addKnowledgeSource,
  getKnowledgeSources,
  deleteKnowledgeSource,
} from "../controllers/knowledgeController";
import { authenticate } from "../middleware/auth";
import { validate } from "../utils/validation";
import { addKnowledgeSourceSchema } from "../utils/validation";

const router = express.Router({ mergeParams: true });

// All routes require authentication
router.use(authenticate);

router.post(
  "/",
  validate(addKnowledgeSourceSchema),
  addKnowledgeSource
);
router.get("/", getKnowledgeSources);
router.delete("/:knowledgeSourceId", deleteKnowledgeSource);

export default router;


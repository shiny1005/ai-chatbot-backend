import express from "express";
import { uploadFile, getFile } from "../controllers/uploadController";
import { authenticate } from "../middleware/auth";
import { uploadSingle, handleUploadError } from "../middleware/upload";

const router = express.Router();

// Upload file (requires authentication)
router.post("/", authenticate, uploadSingle, handleUploadError, uploadFile);

// Get file (public, but you might want to add authentication/authorization)
router.get("/:filename", getFile);

export default router;


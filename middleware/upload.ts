import multer from "multer";
import path from "path";
import { Request } from "express";
import { logger } from "../utils/logger";

// Allowed file types
const ALLOWED_EXTENSIONS = [
  // Images
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  // Documents
  ".txt",
  ".rtf",
  ".xlsx",
  ".docx",
  ".pdf",
  // Media
  ".mp3",
  ".mp4",
];

// Disallowed file types
const DISALLOWED_EXTENSIONS = [".exe", ".dmg", ".mov", ".rar", ".zip"];

// Maximum file size: 10 MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Configure storage
const storage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    // Store files in uploads directory
    const uploadPath = path.join(process.cwd(), "uploads");
    cb(null, uploadPath);
  },
  filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

// File filter function
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void => {
  const ext = path.extname(file.originalname).toLowerCase();

  // Check if file type is disallowed
  if (DISALLOWED_EXTENSIONS.includes(ext)) {
    cb(new Error(`File type ${ext} is not allowed. Disallowed formats: ${DISALLOWED_EXTENSIONS.join(", ")}`));
    return;
  }

  // Check if file type is allowed
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    cb(
      new Error(
        `File type ${ext} is not supported. Supported formats: images (.jpg, .jpeg, .png, .gif), documents (.txt, .rtf, .xlsx, .docx, .pdf), media (.mp3, .mp4)`
      )
    );
    return;
  }

  cb(null, true);
};

// Configure multer
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
});

// Single file upload middleware
export const uploadSingle = upload.single("file");

// Error handler for multer errors
export const handleUploadError = (
  err: any,
  req: Request,
  res: any,
  next: any
): void => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      logger.error(`File upload error: File too large - ${err.message}`);
      res.status(400).json({
        success: false,
        error: {
          message: `File size exceeds the maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)} MB`,
        },
      });
      return;
    }
    logger.error(`File upload error: ${err.message}`);
    res.status(400).json({
      success: false,
      error: {
        message: err.message,
      },
    });
    return;
  }

  if (err) {
    logger.error(`File upload error: ${err.message}`);
    res.status(400).json({
      success: false,
      error: {
        message: err.message || "File upload failed",
      },
    });
    return;
  }

  next();
};


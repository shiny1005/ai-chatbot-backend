import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { logger } from "../utils/logger";
import path from "path";
import fs from "fs/promises";

/**
 * Upload a file for chat attachment
 */
export const uploadFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        error: {
          message: "No file uploaded",
        },
      });
      return;
    }

    const file = req.file;
    const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}`;
    const fileUrl = `${baseUrl}/uploads/${file.filename}`;

    logger.info(`File uploaded: ${file.filename} by user ${req.user?.userId}`);

    res.status(200).json({
      success: true,
      data: {
        file: {
          filename: file.filename,
          originalName: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          url: fileUrl,
        },
      },
    });
  } catch (error) {
    logger.error(`Upload file error: ${error}`);
    res.status(500).json({
      success: false,
      error: {
        message: "Failed to upload file",
      },
    });
  }
};

/**
 * Get uploaded file
 */
export const getFile = async (req: any, res: Response): Promise<void> => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.cwd(), "uploads", filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      res.status(404).json({
        success: false,
        error: {
          message: "File not found",
        },
      });
      return;
    }

    res.sendFile(path.resolve(filePath));
  } catch (error) {
    logger.error(`Get file error: ${error}`);
    res.status(500).json({
      success: false,
      error: {
        message: "Failed to retrieve file",
      },
    });
  }
};


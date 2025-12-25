import { Response } from "express";
import { Chatbot } from "../models/Chatbot";
import { AuthRequest } from "../middleware/auth";
import { NotFoundError, AuthorizationError } from "../utils/errors";
import { checkOwnership } from "../middleware/auth";
import { generateEmbedCode } from "../utils/generateEmbedCode";
import { logger } from "../utils/logger";

/**
 * Create a new chatbot
 */
export const createChatbot = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { name, widgetSettings } = req.body;
    const userId = req.user!.userId;

    // Generate unique embed code
    let embedCode = generateEmbedCode();
    let isUnique = false;
    while (!isUnique) {
      const existing = await Chatbot.findOne({ embedCode });
      if (!existing) {
        isUnique = true;
      } else {
        embedCode = generateEmbedCode();
      }
    }

    const chatbot = new Chatbot({
      name,
      userId,
      widgetSettings: widgetSettings || {},
      embedCode,
      isActive: true,
    });

    await chatbot.save();

    logger.info(`Chatbot created: ${chatbot._id} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: "Chatbot created successfully",
      data: { chatbot },
    });
  } catch (error) {
    logger.error(`Create chatbot error: ${error}`);
    throw error;
  }
};

/**
 * Get all chatbots for the authenticated user
 */
export const getChatbots = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const chatbots = await Chatbot.find({ userId })
      .sort({ createdAt: -1 })
      .select("-__v");

    res.status(200).json({
      success: true,
      data: { chatbots },
    });
  } catch (error) {
    logger.error(`Get chatbots error: ${error}`);
    throw error;
  }
};

/**
 * Get a single chatbot by ID
 */
export const getChatbot = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    const chatbot = await Chatbot.findById(id);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }

    // Check ownership
    checkOwnership(chatbot.userId.toString(), userId);

    res.status(200).json({
      success: true,
      data: { chatbot },
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Get chatbot error: ${error}`);
    throw error;
  }
};

/**
 * Update a chatbot
 */
export const updateChatbot = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const updates = req.body;

    const chatbot = await Chatbot.findById(id);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }

    // Check ownership
    checkOwnership(chatbot.userId.toString(), userId);

    // Update fields
    Object.keys(updates).forEach((key) => {
      if (key === "widgetSettings" && updates[key]) {
        chatbot.widgetSettings = { ...chatbot.widgetSettings, ...updates[key] };
      } else if (key !== "userId" && key !== "embedCode" && key !== "_id") {
        (chatbot as any)[key] = updates[key];
      }
    });

    await chatbot.save();

    logger.info(`Chatbot updated: ${chatbot._id}`);

    res.status(200).json({
      success: true,
      message: "Chatbot updated successfully",
      data: { chatbot },
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Update chatbot error: ${error}`);
    throw error;
  }
};

/**
 * Delete a chatbot
 */
export const deleteChatbot = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    const chatbot = await Chatbot.findById(id);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }

    // Check ownership
    checkOwnership(chatbot.userId.toString(), userId);

    await Chatbot.findByIdAndDelete(id);

    logger.info(`Chatbot deleted: ${id}`);

    res.status(200).json({
      success: true,
      message: "Chatbot deleted successfully",
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Delete chatbot error: ${error}`);
    throw error;
  }
};

/**
 * Get default demo chatbot (public endpoint)
 */
export const getDefaultChatbot = async (
  _req: any,
  res: Response
): Promise<void> => {
  try {
    const chatbot = await Chatbot.findOne({
      name: "Demo Chatbot",
      isActive: true,
    });

    if (!chatbot) {
      res.status(404).json({
        success: false,
        error: {
          message: "Default chatbot not found",
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { chatbot },
    });
  } catch (error) {
    logger.error(`Get default chatbot error: ${error}`);
    throw error;
  }
};


import { Response } from "express";
import { Chatbot } from "../models/Chatbot";
import { KnowledgeSource } from "../models/KnowledgeSource";
import { AuthRequest } from "../middleware/auth";
import { NotFoundError, AuthorizationError, ValidationError } from "../utils/errors";
import { checkOwnership } from "../middleware/auth";
import { addCrawlJob } from "../jobs/crawlQueue";
import { logger } from "../utils/logger";
import { validateUrl } from "../services/crawlerService";

/**
 * Add a knowledge source (website URL, document, etc.)
 */
export const addKnowledgeSource = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { chatbotId } = req.params;
    const { type, source } = req.body;
    const userId = req.user!.userId;

    // Verify chatbot exists and user owns it
    const chatbot = await Chatbot.findById(chatbotId);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }
    checkOwnership(chatbot.userId.toString(), userId);

    // Validate source based on type
    if (type === "website") {
      if (!validateUrl(source)) {
        throw new ValidationError("Invalid URL format");
      }
    }

    // Create knowledge source
    const knowledgeSource = new KnowledgeSource({
      chatbotId,
      type,
      source,
      contentChunks: [],
      status: "pending",
    });

    await knowledgeSource.save();

    // Trigger background job for processing
    if (type === "website") {
      await addCrawlJob({
        knowledgeSourceId: knowledgeSource._id.toString(),
        url: source,
      });
    } else {
      // For other types, you'd handle them differently
      knowledgeSource.status = "failed";
      knowledgeSource.errorMessage = "Processing for this type is not yet implemented";
      await knowledgeSource.save();
    }

    logger.info(`Knowledge source added: ${knowledgeSource._id} for chatbot ${chatbotId}`);

    res.status(201).json({
      success: true,
      message: "Knowledge source added successfully. Processing will begin shortly.",
      data: { knowledgeSource },
    });
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof AuthorizationError ||
      error instanceof ValidationError
    ) {
      throw error;
    }
    logger.error(`Add knowledge source error: ${error}`);
    throw error;
  }
};

/**
 * Get all knowledge sources for a chatbot
 */
export const getKnowledgeSources = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { chatbotId } = req.params;
    const userId = req.user!.userId;

    // Verify chatbot exists and user owns it
    const chatbot = await Chatbot.findById(chatbotId);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }
    checkOwnership(chatbot.userId.toString(), userId);

    const knowledgeSources = await KnowledgeSource.find({ chatbotId })
      .sort({ createdAt: -1 })
      .select("-contentChunks.embedding"); // Don't send embeddings to client

    res.status(200).json({
      success: true,
      data: { knowledgeSources },
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Get knowledge sources error: ${error}`);
    throw error;
  }
};

/**
 * Delete a knowledge source
 */
export const deleteKnowledgeSource = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { chatbotId, knowledgeSourceId } = req.params;
    const userId = req.user!.userId;

    // Verify chatbot exists and user owns it
    const chatbot = await Chatbot.findById(chatbotId);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }
    checkOwnership(chatbot.userId.toString(), userId);

    // Verify knowledge source exists and belongs to chatbot
    const knowledgeSource = await KnowledgeSource.findById(knowledgeSourceId);
    if (!knowledgeSource) {
      throw new NotFoundError("Knowledge source");
    }
    if (knowledgeSource.chatbotId.toString() !== chatbotId) {
      throw new AuthorizationError("Knowledge source does not belong to this chatbot");
    }

    await KnowledgeSource.findByIdAndDelete(knowledgeSourceId);

    logger.info(`Knowledge source deleted: ${knowledgeSourceId}`);

    res.status(200).json({
      success: true,
      message: "Knowledge source deleted successfully",
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Delete knowledge source error: ${error}`);
    throw error;
  }
};


import { Response } from "express";
import { Chatbot } from "../models/Chatbot";
import { Conversation } from "../models/Conversation";
import { AuthRequest } from "../middleware/auth";
import { NotFoundError, AuthorizationError } from "../utils/errors";
import { checkOwnership } from "../middleware/auth";
import { logger } from "../utils/logger";

/**
 * Get analytics for a chatbot
 */
export const getChatbotAnalytics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    // Verify chatbot exists and user owns it
    const chatbot = await Chatbot.findById(id);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }
    checkOwnership(chatbot.userId.toString(), userId);

    // Get conversation statistics
    const totalConversations = await Conversation.countDocuments({
      chatbotId: id,
    });

    const resolvedConversations = await Conversation.countDocuments({
      chatbotId: id,
      isResolved: true,
    });

    // Get total messages
    const conversations = await Conversation.find({ chatbotId: id }).select(
      "messages"
    );
    const totalMessages = conversations.reduce(
      (sum, conv) => sum + conv.messages.length,
      0
    );

    // Get messages in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentConversations = await Conversation.find({
      chatbotId: id,
      createdAt: { $gte: thirtyDaysAgo },
    }).select("messages");

    const recentMessages = recentConversations.reduce(
      (sum, conv) => sum + conv.messages.length,
      0
    );

    // Get average messages per conversation
    const avgMessagesPerConversation =
      totalConversations > 0
        ? (totalMessages / totalConversations).toFixed(2)
        : 0;

    res.status(200).json({
      success: true,
      data: {
        chatbotId: id,
        totalConversations,
        resolvedConversations,
        unresolvedConversations: totalConversations - resolvedConversations,
        totalMessages,
        recentMessages,
        avgMessagesPerConversation: parseFloat(avgMessagesPerConversation),
      },
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Get analytics error: ${error}`);
    throw error;
  }
};

/**
 * Get conversation history for a chatbot
 */
export const getConversations = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    // Verify chatbot exists and user owns it
    const chatbot = await Chatbot.findById(id);
    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }
    checkOwnership(chatbot.userId.toString(), userId);

    const skip = (page - 1) * limit;

    const conversations = await Conversation.find({ chatbotId: id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-messages.metadata");

    const total = await Conversation.countDocuments({ chatbotId: id });

    res.status(200).json({
      success: true,
      data: {
        conversations,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthorizationError) {
      throw error;
    }
    logger.error(`Get conversations error: ${error}`);
    throw error;
  }
};


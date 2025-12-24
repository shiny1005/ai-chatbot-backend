import { Server as SocketIOServer } from "socket.io";
import { Chatbot } from "../models/Chatbot";
import { Conversation } from "../models/Conversation";
import { generateEmbedding, streamChatResponse } from "../services/openaiService";
import { searchRelevantContent } from "../services/knowledgeService";
import { logger } from "../utils/logger";

interface ChatSocket extends SocketIOServer {
  chatbotId?: string;
  visitorId?: string;
}

/**
 * Setup WebSocket handlers for chat
 */
export const setupChatHandlers = (io: SocketIOServer): void => {
  io.on("connection", async (socket: any) => {
    const { chatbotId, visitorId } = socket.handshake.query;

    if (!chatbotId || !visitorId) {
      logger.warn("WebSocket connection rejected: missing chatbotId or visitorId");
      socket.disconnect();
      return;
    }

    // Verify chatbot exists and is active
    const chatbot = await Chatbot.findOne({
      $or: [{ _id: chatbotId }, { embedCode: chatbotId }],
      isActive: true,
    });

    if (!chatbot) {
      logger.warn(`WebSocket connection rejected: chatbot not found - ${chatbotId}`);
      socket.disconnect();
      return;
    }

    socket.chatbotId = chatbot._id.toString();
    socket.visitorId = visitorId;

    logger.info(`WebSocket connected: chatbot=${socket.chatbotId}, visitor=${visitorId}`);

    // Get or create conversation
    let conversation = await Conversation.findOne({
      chatbotId: socket.chatbotId,
      visitorId,
    });

    if (!conversation) {
      conversation = new Conversation({
        chatbotId: socket.chatbotId,
        visitorId,
        messages: [],
        isResolved: false,
      });
      await conversation.save();
    }

    // Send conversation history
    if (conversation.messages.length > 0) {
      socket.emit("history", {
        messages: conversation.messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp,
        })),
      });
    }

    // Handle incoming messages
    socket.on("message", async (data: { content: string }) => {
      try {
        const { content } = data;

        if (!content || typeof content !== "string" || content.trim().length === 0) {
          socket.emit("error", { message: "Invalid message" });
          return;
        }

        // Add user message to conversation
        conversation!.messages.push({
          role: "user",
          content: content.trim(),
          timestamp: new Date(),
        });

        await conversation!.save();

        // Generate embedding for the query
        const queryEmbedding = await generateEmbedding(content.trim());

        // Search for relevant content
        const relevantContent = await searchRelevantContent(
          socket.chatbotId!,
          queryEmbedding,
          3
        );

        // Build context from relevant content
        const context = relevantContent
          .map((item) => item.content)
          .join("\n\n");

        // Get conversation history for context
        const conversationHistory = conversation!.messages
          .slice(-10) // Last 10 messages
          .map((msg) => ({
            role: msg.role,
            content: msg.content,
          }));

        // Generate AI response with streaming
        let fullResponse = "";
        const sources = relevantContent.map((item) => item.metadata?.url || "").filter(Boolean);

        try {
          for await (const chunk of streamChatResponse(
            conversationHistory,
            context || undefined
          )) {
            fullResponse += chunk;
            socket.emit("message", {
              type: "chunk",
              content: chunk,
            });
          }

          // Send completion signal
          socket.emit("message", {
            type: "complete",
            content: fullResponse,
            role: "assistant",
          });

          // Add assistant message to conversation
          conversation!.messages.push({
            role: "assistant",
            content: fullResponse,
            timestamp: new Date(),
            metadata: {
              sources: sources.length > 0 ? sources : undefined,
            },
          });

          await conversation!.save();
        } catch (error) {
          logger.error(`Error generating response: ${error}`);
          const errorMessage = "I apologize, but I'm having trouble processing your request. Please try again.";

          socket.emit("message", {
            type: "complete",
            content: errorMessage,
            role: "assistant",
          });

          conversation!.messages.push({
            role: "assistant",
            content: errorMessage,
            timestamp: new Date(),
          });

          await conversation!.save();
        }
      } catch (error) {
        logger.error(`WebSocket message error: ${error}`);
        socket.emit("error", {
          message: "An error occurred while processing your message",
        });
      }
    });

    // Handle disconnect
    socket.on("disconnect", () => {
      logger.info(`WebSocket disconnected: chatbot=${socket.chatbotId}, visitor=${socket.visitorId}`);
    });

    // Handle errors
    socket.on("error", (error: Error) => {
      logger.error(`WebSocket error: ${error.message}`);
    });
  });
};


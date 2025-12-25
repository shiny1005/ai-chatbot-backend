import { Server as SocketIOServer } from "socket.io";
import { Chatbot } from "../models/Chatbot";
import { Conversation } from "../models/Conversation";
import { generateEmbedding, streamChatResponse } from "../services/openaiService";
import { searchRelevantContent } from "../services/knowledgeService";
import { logger } from "../utils/logger";
import { generateFallbackResponse } from "../utils/fallbackResponse";

// Removed unused interface

/**
 * Setup WebSocket handlers for chat
 */
export const setupChatHandlers = (io: SocketIOServer): void => {
  io.on("connection", async (socket: any) => {
    const { chatbotId, visitorId } = socket.handshake.query;

    if (!chatbotId || !visitorId) {
      logger.warn("WebSocket connection rejected: missing chatbotId or visitorId");
      socket.emit("error", { message: "Missing chatbotId or visitorId" });
      socket.disconnect();
      return;
    }

    // Verify chatbot exists and is active
    // Only search by embedCode if chatbotId is not a valid ObjectId
    let chatbot;
    try {
      // Try to find by embedCode first (most common case)
      chatbot = await Chatbot.findOne({
        embedCode: chatbotId,
        isActive: true,
      });

      // If not found and chatbotId looks like an ObjectId, try by _id
      if (!chatbot && /^[0-9a-fA-F]{24}$/.test(chatbotId)) {
        chatbot = await Chatbot.findOne({
          _id: chatbotId,
          isActive: true,
        });
      }
    } catch (error) {
      logger.error(`Error finding chatbot: ${error}`);
      socket.emit("error", { message: "Error finding chatbot" });
      socket.disconnect();
      return;
    }

    if (!chatbot) {
      logger.warn(`WebSocket connection rejected: chatbot not found - ${chatbotId}`);
      socket.emit("error", { message: `Chatbot not found: ${chatbotId}` });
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

        // Try to generate embedding and search for relevant content
        let relevantContent: any[] = [];
        let context = "";
        
        try {
          const queryEmbedding = await generateEmbedding(content.trim());
          relevantContent = await searchRelevantContent(
            socket.chatbotId!,
            queryEmbedding,
            3
          );
          context = relevantContent
            .map((item) => item.content)
            .join("\n\n");
        } catch (embeddingError: any) {
          logger.warn(`Embedding/search error (continuing without RAG): ${embeddingError.message}`);
          // Continue without RAG context if embedding fails
        }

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
        } catch (error: any) {
          logger.error(`Error generating response: ${error.message || error}`);
          logger.error(`Error details: status=${error.status}, code=${error.code}, type=${error.type}`);
          
          // Check if it's a region/access error
          const isAccessError = error.message?.includes("403") || 
                               error.message?.includes("Country") || 
                               error.message?.includes("region") ||
                               error.message?.includes("territory") ||
                               error.status === 403 ||
                               error.code === "insufficient_quota" ||
                               error.message?.includes("quota") ||
                               error.type === "insufficient_quota";
          
          let errorMessage: string;
          if (isAccessError) {
            // Use fallback response generator for region-restricted access
            errorMessage = generateFallbackResponse(content.trim(), conversationHistory);
            
            // Stream the fallback response to simulate real-time chat
            const words = errorMessage.split(" ");
            for (let i = 0; i < words.length; i++) {
              const chunk = (i === 0 ? "" : " ") + words[i];
              await new Promise(resolve => setTimeout(resolve, 50)); // Small delay for streaming effect
              socket.emit("message", {
                type: "chunk",
                content: chunk,
              });
            }
          } else {
            errorMessage = "I apologize, but I'm having trouble processing your request right now. Please try again in a moment.";
          }

          // Send completion signal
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


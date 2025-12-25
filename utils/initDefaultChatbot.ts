import { Chatbot } from "../models/Chatbot";
import { User } from "../models/User";
import { generateEmbedCode } from "./generateEmbedCode";
import { logger } from "./logger";

/**
 * Initialize a default demo chatbot for testing
 * This creates a chatbot that can be used without user registration
 */
export const initDefaultChatbot = async (): Promise<void> => {
  try {
    // Check if default chatbot already exists
    const existingChatbot = await Chatbot.findOne({
      name: "Demo Chatbot",
    });

    if (existingChatbot) {
      logger.info("Default demo chatbot already exists");
      return;
    }

    // Find or create a demo user
    let demoUser = await User.findOne({ email: "demo@chatbot.ai" });

    if (!demoUser) {
      // Create a demo user (password won't be used, but required by schema)
      demoUser = new User({
        email: "demo@chatbot.ai",
        password: "demo_password_not_used",
        name: "Demo User",
        plan: "free",
      });
      await demoUser.save();
      logger.info("Created demo user for default chatbot");
    }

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

    // Create default chatbot
    const defaultChatbot = new Chatbot({
      name: "Demo Chatbot",
      userId: demoUser._id,
      widgetSettings: {
        primaryColor: "#007bff",
        greetingMessage: "Hello! I'm your AI assistant. How can I help you today?",
        position: "bottom-right",
        showAvatar: true,
      },
      embedCode,
      isActive: true,
    });

    await defaultChatbot.save();
    logger.info(`✅ Default demo chatbot created with embedCode: ${embedCode}`);
  } catch (error) {
    logger.error(`Failed to initialize default chatbot: ${error}`);
    // Don't throw - allow server to start even if default chatbot creation fails
  }
};


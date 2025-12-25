/**
 * Simple fallback response generator when OpenAI is unavailable
 * Provides basic rule-based responses
 */
export const generateFallbackResponse = (
  userMessage: string,
  conversationHistory: Array<{ role: string; content: string }>
): string => {
  const message = userMessage.toLowerCase().trim();

  // Greeting responses
  if (message.match(/^(hi|hello|hey|greetings|good morning|good afternoon|good evening)/)) {
    return "Hello! I'm here to help you. How can I assist you today?";
  }

  // Help requests
  if (message.match(/(help|support|assist|what can you do)/)) {
    return "I'm an AI assistant designed to help answer your questions. Feel free to ask me anything, and I'll do my best to assist you!";
  }

  // Thank you responses
  if (message.match(/(thank|thanks|appreciate|grateful)/)) {
    return "You're welcome! Is there anything else I can help you with?";
  }

  // Goodbye responses
  if (message.match(/(bye|goodbye|see you|farewell|exit|quit)/)) {
    return "Goodbye! Feel free to come back anytime if you need assistance. Have a great day!";
  }

  // Question patterns
  if (message.includes("?")) {
    return "That's an interesting question! Unfortunately, I'm currently operating in limited mode due to regional restrictions. For detailed answers, please contact support or check our documentation.";
  }

  // Default response
  return "I understand. Unfortunately, I'm currently operating in limited mode due to regional restrictions on AI services. For more detailed assistance, please contact our support team or check our help documentation.";
};


import { Response } from "express";
import { Chatbot } from "../models/Chatbot";
import { NotFoundError } from "../utils/errors";
import { logger } from "../utils/logger";

/**
 * Generate embeddable widget script
 */
export const getWidgetScript = async (
  req: any,
  res: Response
): Promise<void> => {
  try {
    const { chatbotId } = req.params;

    // Find chatbot by embedCode (chatbotId is actually the embedCode)
    const chatbot = await Chatbot.findOne({
      $or: [{ _id: chatbotId }, { embedCode: chatbotId }],
      isActive: true,
    });

    if (!chatbot) {
      throw new NotFoundError("Chatbot");
    }

    // Generate widget script
    const widgetScript = generateWidgetScript(chatbot);

    // Set content type to JavaScript
    res.setHeader("Content-Type", "application/javascript");
    res.setHeader("Cache-Control", "public, max-age=3600"); // Cache for 1 hour

    res.status(200).send(widgetScript);
  } catch (error) {
    if (error instanceof NotFoundError) {
      res.status(404).send("// Chatbot not found");
      return;
    }
    logger.error(`Widget script error: ${error}`);
    res.status(500).send("// Error loading widget");
  }
};

/**
 * Generate the widget JavaScript code
 */
const generateWidgetScript = (chatbot: any): string => {
  const apiUrl = process.env.API_URL || "http://localhost:3000";
  const wsUrl = process.env.WS_URL || apiUrl.replace(/^https?:/, "ws:");
  
  // Build avatar HTML in TypeScript to avoid nested template literal issues
  const avatarHtml = chatbot.widgetSettings.showAvatar
    ? '<div style="width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center;">🤖</div>'
    : '';
  
  return `
(function() {
  'use strict';
  
  const chatbotId = '${chatbot.embedCode}';
  const apiUrl = '${apiUrl}';
  const wsUrl = '${wsUrl}';
  const settings = ${JSON.stringify(chatbot.widgetSettings)};
  
  // Load Socket.io client if not already loaded
  if (typeof io === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdn.socket.io/4.7.2/socket.io.min.js';
    script.onload = initWidget;
    document.head.appendChild(script);
  } else {
    initWidget();
  }
  
  function initWidget() {
    // Generate unique visitor ID
    let visitorId = localStorage.getItem('chatbot_visitor_id');
    if (!visitorId) {
      visitorId = 'visitor_' + Math.random().toString(36).substr(2, 9) + Date.now();
      localStorage.setItem('chatbot_visitor_id', visitorId);
    }
  
  // Create widget container
  const widgetContainer = document.createElement('div');
  widgetContainer.id = 'ai-chatbot-widget';
  widgetContainer.style.cssText = \`
    position: fixed;
    ${chatbot.widgetSettings.position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
    ${chatbot.widgetSettings.position.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  \`;
  
  // Create chat button
  const chatButton = document.createElement('div');
  chatButton.style.cssText = \`
    width: 60px;
    height: 60px;
    border-radius: 50%;
    background-color: ${chatbot.widgetSettings.primaryColor};
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    transition: transform 0.2s;
  \`;
  chatButton.innerHTML = \`<svg width="24" height="24" fill="white" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>\`;
  chatButton.onmouseover = () => chatButton.style.transform = 'scale(1.1)';
  chatButton.onmouseout = () => chatButton.style.transform = 'scale(1)';
  
  // Create chat window
  const chatWindow = document.createElement('div');
  chatWindow.style.cssText = \`
    position: absolute;
    ${chatbot.widgetSettings.position.includes('bottom') ? 'bottom: 70px;' : 'top: 70px;'}
    ${chatbot.widgetSettings.position.includes('right') ? 'right: 0;' : 'left: 0;'}
    width: 380px;
    height: 600px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
    display: none;
    flex-direction: column;
    overflow: hidden;
  \`;
  
  // Chat header
  const chatHeader = document.createElement('div');
  chatHeader.style.cssText = \`
    background-color: ${chatbot.widgetSettings.primaryColor};
    color: white;
    padding: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
  \`;
  chatHeader.innerHTML = ${JSON.stringify(avatarHtml)} + \`
    <div>
      <div style="font-weight: 600;">${chatbot.name}</div>
      <div style="font-size: 12px; opacity: 0.9;">Online</div>
    </div>
    <div style="margin-left: auto; cursor: pointer;" onclick="document.getElementById('ai-chatbot-widget').querySelector('[data-chat-window]').style.display='none'">✕</div>
  \`;
  chatWindow.appendChild(chatHeader);
  
  // Messages container
  const messagesContainer = document.createElement('div');
  messagesContainer.style.cssText = \`
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  \`;
  chatWindow.appendChild(messagesContainer);
  
  // Add greeting message
  const greetingMsg = document.createElement('div');
  greetingMsg.style.cssText = \`
    align-self: flex-start;
    background: #f0f0f0;
    padding: 12px;
    border-radius: 12px;
    max-width: 80%;
  \`;
  greetingMsg.textContent = settings.greetingMessage || 'Hello! How can I help you today?';
  messagesContainer.appendChild(greetingMsg);
  
  // Input container
  const inputContainer = document.createElement('div');
  inputContainer.style.cssText = \`
    padding: 12px;
    border-top: 1px solid #e0e0e0;
    display: flex;
    gap: 8px;
  \`;
  
  const messageInput = document.createElement('input');
  messageInput.type = 'text';
  messageInput.placeholder = 'Type your message...';
  messageInput.style.cssText = \`
    flex: 1;
    padding: 10px;
    border: 1px solid #e0e0e0;
    border-radius: 20px;
    outline: none;
  \`;
  
  const sendButton = document.createElement('button');
  sendButton.textContent = 'Send';
  sendButton.style.cssText = \`
    padding: 10px 20px;
    background-color: ${chatbot.widgetSettings.primaryColor};
    color: white;
    border: none;
    border-radius: 20px;
    cursor: pointer;
  \`;
  
  inputContainer.appendChild(messageInput);
  inputContainer.appendChild(sendButton);
  chatWindow.appendChild(inputContainer);
  
  chatWindow.setAttribute('data-chat-window', 'true');
  
    // Socket.io connection
    let socket = null;
    
    function connectSocket() {
      socket = io(wsUrl, {
        query: {
          chatbotId: chatbotId,
          visitorId: visitorId
        },
        transports: ['websocket', 'polling']
      });
      
      socket.on('connect', () => {
        console.log('Connected to chatbot');
      });
      
      socket.on('history', (data) => {
        if (data.messages && data.messages.length > 0) {
          data.messages.forEach(msg => {
            addMessage(msg.content, msg.role);
          });
        }
      });
      
      socket.on('message', (data) => {
        if (data.type === 'chunk') {
          // Streaming chunk - append to last message or create new
          const lastMsg = messagesContainer.lastElementChild;
          if (lastMsg && lastMsg.dataset.role === 'assistant' && lastMsg.dataset.streaming === 'true') {
            lastMsg.textContent += data.content;
          } else {
            const msgDiv = document.createElement('div');
            msgDiv.dataset.role = 'assistant';
            msgDiv.dataset.streaming = 'true';
            msgDiv.style.cssText = \`
              align-self: flex-start;
              background: #f0f0f0;
              color: black;
              padding: 12px;
              border-radius: 12px;
              max-width: 80%;
              word-wrap: break-word;
            \`;
            msgDiv.textContent = data.content;
            messagesContainer.appendChild(msgDiv);
          }
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        } else if (data.type === 'complete') {
          // Message complete
          const lastMsg = messagesContainer.lastElementChild;
          if (lastMsg && lastMsg.dataset.streaming === 'true') {
            lastMsg.dataset.streaming = 'false';
          } else {
            addMessage(data.content, 'assistant');
          }
        }
      });
      
      socket.on('error', (error) => {
        console.error('Socket error:', error);
        addMessage('Connection error. Please try again.', 'assistant');
      });
      
      socket.on('disconnect', () => {
        console.log('Disconnected from chatbot');
        setTimeout(connectSocket, 3000);
      });
    }
  
  function addMessage(content, role) {
    const msgDiv = document.createElement('div');
    msgDiv.style.cssText = \`
      align-self: \${role === 'user' ? 'flex-end' : 'flex-start'};
      background: \${role === 'user' ? chatbot.widgetSettings.primaryColor : '#f0f0f0'};
      color: \${role === 'user' ? 'white' : 'black'};
      padding: 12px;
      border-radius: 12px;
      max-width: 80%;
      word-wrap: break-word;
    \`;
    msgDiv.textContent = content;
    messagesContainer.appendChild(msgDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
  
    function sendMessage() {
      const message = messageInput.value.trim();
      if (!message || !socket || !socket.connected) return;
      
      addMessage(message, 'user');
      socket.emit('message', { content: message });
      messageInput.value = '';
    }
  
  sendButton.onclick = sendMessage;
  messageInput.onkeypress = (e) => {
    if (e.key === 'Enter') sendMessage();
  };
  
    chatButton.onclick = () => {
      const isVisible = chatWindow.style.display === 'flex';
      chatWindow.style.display = isVisible ? 'none' : 'flex';
      if (!isVisible && !socket) {
        connectSocket();
      }
    };
    
    widgetContainer.appendChild(chatButton);
    widgetContainer.appendChild(chatWindow);
    document.body.appendChild(widgetContainer);
    
    // Connect Socket.io when widget is loaded
    if (typeof io !== 'undefined') {
      connectSocket();
    }
  }
})();
`;
};


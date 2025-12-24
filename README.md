# AI Chatbot Backend - Production-Ready SaaS Platform

A complete, modular, multi-tenant backend for an AI-powered chatbot platform similar to Tidio and Noupe. Built with Node.js, TypeScript, Express.js, MongoDB, and OpenAI.

## 🚀 Features

- **User Authentication**: JWT-based signup/login system
- **Multi-Tenant Architecture**: Isolated chatbots and data per user
- **Chatbot Management**: CRUD operations for chatbots with customizable widget settings
- **Knowledge Base**: 
  - Website crawling and content ingestion
  - Document upload support
  - RAG (Retrieval-Augmented Generation) with embeddings
  - Vector search for relevant content retrieval
- **Real-Time Chat**: WebSocket-based chat handling with Socket.io
- **Background Jobs**: BullMQ with Redis for async processing (crawling, embedding)
- **Analytics**: Conversation tracking, message counts, resolution metrics
- **Embeddable Widget**: Generate unique JavaScript widget scripts per chatbot
- **Production Ready**: Error handling, validation, rate limiting, logging

## 📋 Prerequisites

- **Node.js** v18 or higher
- **MongoDB** (local or MongoDB Atlas)
- **Redis** (for BullMQ and Socket.io adapter)
- **OpenAI API Key** (for AI responses and embeddings)

## 🛠️ Installation

1. **Clone and navigate to backend directory:**
```bash
cd backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/ai-chatbot

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
JWT_EXPIRES_IN=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# OpenAI
OPENAI_API_KEY=your-openai-api-key-here

# Vector Database (optional - for production)
PINECONE_API_KEY=
PINECONE_ENVIRONMENT=
PINECONE_INDEX_NAME=ai-chatbot-embeddings
USE_MONGODB_VECTOR_SEARCH=false

# CORS
CORS_ORIGIN=http://localhost:5173

# API URLs (for widget script)
API_URL=http://localhost:3000
WS_URL=ws://localhost:3000
```

4. **Start MongoDB and Redis:**
   - MongoDB: Ensure MongoDB is running locally or use MongoDB Atlas connection string
   - Redis: `redis-server` (or use Redis Cloud)

5. **Run the server:**
```bash
# Development mode (with hot reload)
npm run dev

# Production mode
npm run build
npm start
```

The server will start on `http://localhost:3000`

## 📁 Project Structure

```
backend/
├── config/
│   └── database.ts              # MongoDB connection
├── controllers/
│   ├── authController.ts        # Authentication logic
│   ├── chatbotController.ts     # Chatbot CRUD
│   ├── knowledgeController.ts    # Knowledge base management
│   ├── widgetController.ts      # Widget script generation
│   └── analyticsController.ts    # Analytics endpoints
├── models/
│   ├── User.ts                  # User model
│   ├── Chatbot.ts               # Chatbot model
│   ├── KnowledgeSource.ts       # Knowledge source model
│   └── Conversation.ts          # Conversation model
├── routes/
│   ├── authRoutes.ts            # Auth endpoints
│   ├── chatbotRoutes.ts         # Chatbot endpoints
│   ├── knowledgeRoutes.ts       # Knowledge endpoints
│   ├── widgetRoutes.ts          # Widget endpoints
│   └── analyticsRoutes.ts       # Analytics endpoints
├── services/
│   ├── openaiService.ts         # OpenAI integration
│   ├── knowledgeService.ts      # RAG and embeddings
│   └── crawlerService.ts        # Website crawling
├── middleware/
│   ├── auth.ts                  # JWT authentication
│   ├── errorHandler.ts          # Error handling
│   └── rateLimiter.ts           # Rate limiting
├── utils/
│   ├── logger.ts                # Winston logger
│   ├── errors.ts                # Custom error classes
│   ├── validation.ts            # Zod validation schemas
│   └── generateEmbedCode.ts     # Embed code generator
├── jobs/
│   ├── crawlQueue.ts            # BullMQ queue setup
│   └── crawlWorker.ts           # Background worker
├── websockets/
│   └── chatHandler.ts           # Socket.io chat handlers
├── index.ts                     # Express app entry point
├── package.json
├── tsconfig.json
└── README.md
```

## 🔌 API Endpoints

### Authentication

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer <token>
```

### Chatbots

#### Create Chatbot
```http
POST /api/chatbots
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My Chatbot",
  "widgetSettings": {
    "primaryColor": "#007bff",
    "greetingMessage": "Hello! How can I help?",
    "position": "bottom-right",
    "showAvatar": true
  }
}
```

#### Get All Chatbots
```http
GET /api/chatbots
Authorization: Bearer <token>
```

#### Get Chatbot
```http
GET /api/chatbots/:id
Authorization: Bearer <token>
```

#### Update Chatbot
```http
PATCH /api/chatbots/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated Name",
  "isActive": true
}
```

#### Delete Chatbot
```http
DELETE /api/chatbots/:id
Authorization: Bearer <token>
```

### Knowledge Sources

#### Add Knowledge Source (Website)
```http
POST /api/chatbots/:chatbotId/knowledge
Authorization: Bearer <token>
Content-Type: application/json

{
  "type": "website",
  "source": "https://example.com"
}
```

#### Get Knowledge Sources
```http
GET /api/chatbots/:chatbotId/knowledge
Authorization: Bearer <token>
```

#### Delete Knowledge Source
```http
DELETE /api/chatbots/:chatbotId/knowledge/:knowledgeSourceId
Authorization: Bearer <token>
```

### Analytics

#### Get Chatbot Analytics
```http
GET /api/chatbots/:chatbotId/analytics
Authorization: Bearer <token>
```

#### Get Conversations
```http
GET /api/chatbots/:chatbotId/analytics/conversations?page=1&limit=20
Authorization: Bearer <token>
```

### Widget

#### Get Widget Script
```http
GET /widget/script/:chatbotId.js
```
Public endpoint - no authentication required. Returns JavaScript widget code.

## 🔌 WebSocket API

### Connection
```javascript
const socket = io('http://localhost:3000', {
  query: {
    chatbotId: 'cb_xxxxx', // Chatbot embed code
    visitorId: 'visitor_xxxxx' // Unique visitor ID
  }
});
```

### Events

#### Send Message
```javascript
socket.emit('message', {
  content: 'Hello, how can you help me?'
});
```

#### Receive Message Chunk (Streaming)
```javascript
socket.on('message', (data) => {
  if (data.type === 'chunk') {
    // Append chunk to UI
    appendToChat(data.content);
  } else if (data.type === 'complete') {
    // Message complete
    console.log('Full response:', data.content);
  }
});
```

#### Receive History
```javascript
socket.on('history', (data) => {
  // Load conversation history
  data.messages.forEach(msg => {
    displayMessage(msg);
  });
});
```

## 🔄 Background Jobs

The system uses BullMQ with Redis for background processing:

- **Website Crawling**: When a website URL is added, a job is queued to crawl and extract content
- **Embedding Generation**: After crawling, content is chunked and embedded using OpenAI
- **Status Tracking**: Knowledge sources have status: `pending` → `processing` → `completed` or `failed`

### Running Workers

Workers are automatically started when the server starts. For production, you may want to run workers separately:

```bash
# In a separate process
npm run dev
```

## 🧪 Testing

```bash
# Type checking
npm run typecheck

# Linting
npm run lint
```

## 🚀 Production Deployment

1. **Environment Variables**: Ensure all production environment variables are set
2. **MongoDB**: Use MongoDB Atlas or managed MongoDB instance
3. **Redis**: Use Redis Cloud or managed Redis instance
4. **Vector Database**: Consider using Pinecone or MongoDB Atlas Vector Search for production
5. **Rate Limiting**: Adjust rate limits based on your needs
6. **Logging**: Configure Winston to write to files or logging service
7. **SSL/TLS**: Use HTTPS in production
8. **Process Manager**: Use PM2 or similar:
```bash
npm install -g pm2
pm2 start dist/index.js --name ai-chatbot-backend
```

## 🔒 Security Features

- JWT authentication with secure token generation
- Password hashing with bcrypt (12 rounds)
- Rate limiting on public endpoints
- Helmet.js for security headers
- CORS configuration
- Input validation with Zod
- Multi-tenancy isolation (users can only access their own data)

## 📊 Database Models

### User
- `email` (unique, indexed)
- `password` (hashed)
- `name`
- `plan` (free/pro/enterprise)
- `createdAt`, `updatedAt`

### Chatbot
- `name`
- `userId` (reference to User)
- `widgetSettings` (color, avatar, greeting, position)
- `embedCode` (unique, indexed)
- `isActive`
- `createdAt`, `updatedAt`

### KnowledgeSource
- `chatbotId` (reference to Chatbot)
- `type` (website/document/faq/text)
- `source` (URL or file path)
- `contentChunks` (array with content and embeddings)
- `status` (pending/processing/completed/failed)
- `createdAt`, `updatedAt`

### Conversation
- `chatbotId` (reference to Chatbot)
- `visitorId` (session identifier)
- `messages` (array of user/assistant messages)
- `isResolved`
- `metadata` (userAgent, ipAddress, referrer)
- `createdAt`, `updatedAt`

## 🛠️ Development

### Adding New Features

1. Create models in `src/models/`
2. Create controllers in `src/controllers/`
3. Create routes in `src/routes/`
4. Add validation schemas in `src/utils/validation.ts`
5. Update main server in `src/index.ts`

### Vector Search

Currently uses simple cosine similarity. For production, integrate:
- **Pinecone**: Set `PINECONE_API_KEY` and related env vars
- **MongoDB Atlas Vector Search**: Enable vector search on MongoDB Atlas

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please ensure code follows TypeScript strict mode and includes proper error handling.

## 📞 Support

For issues or questions, please open an issue in the repository.


# Quick Setup Guide

## Prerequisites Checklist

- [ ] Node.js v18+ installed
- [ ] MongoDB running (local or Atlas connection string)
- [ ] Redis running (local or cloud instance)
- [ ] OpenAI API key

## Step-by-Step Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` with your values:
- `MONGODB_URI`: Your MongoDB connection string
- `JWT_SECRET`: A secure random string (min 32 characters)
- `OPENAI_API_KEY`: Your OpenAI API key
- `REDIS_HOST` and `REDIS_PORT`: Redis connection details

### 3. Start Services

**Terminal 1 - MongoDB:**
```bash
# If using local MongoDB
mongod
```

**Terminal 2 - Redis:**
```bash
# If using local Redis
redis-server
```

**Terminal 3 - Backend Server:**
```bash
npm run dev
```

### 4. Verify Installation

Check health endpoint:
```bash
curl http://localhost:3000/api/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "...",
  "uptime": ...
}
```

## Testing the API

### 1. Register a User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Save the `token` from the response.

### 3. Create a Chatbot
```bash
curl -X POST http://localhost:3000/api/chatbots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "name": "My First Chatbot",
    "widgetSettings": {
      "primaryColor": "#007bff",
      "greetingMessage": "Hello! How can I help?",
      "position": "bottom-right"
    }
  }'
```

Save the `embedCode` from the response.

### 4. Add Knowledge Source (Website)
```bash
curl -X POST http://localhost:3000/api/chatbots/CHATBOT_ID/knowledge \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "type": "website",
    "source": "https://example.com"
  }'
```

### 5. Get Widget Script
```bash
curl http://localhost:3000/widget/script/EMBED_CODE.js
```

Copy the script and add it to an HTML page to test the widget.

## Common Issues

### MongoDB Connection Failed
- Check if MongoDB is running
- Verify `MONGODB_URI` in `.env`
- For Atlas: Ensure IP is whitelisted

### Redis Connection Failed
- Check if Redis is running: `redis-cli ping`
- Verify `REDIS_HOST` and `REDIS_PORT` in `.env`
- Workers will still function without Redis (single-instance mode)

### OpenAI API Errors
- Verify `OPENAI_API_KEY` is set correctly
- Check API key has sufficient credits
- Review OpenAI API rate limits

### WebSocket Connection Issues
- Ensure `WS_URL` in `.env` matches your server URL
- Check CORS settings if connecting from different domain
- Verify chatbot is active (`isActive: true`)

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET` (32+ characters)
3. Configure proper CORS origins
4. Set up MongoDB Atlas or managed MongoDB
5. Use Redis Cloud or managed Redis
6. Configure SSL/TLS (HTTPS)
7. Set up process manager (PM2)
8. Configure logging to files or service
9. Set up monitoring and alerts

## Next Steps

- Integrate Pinecone or MongoDB Atlas Vector Search for production
- Add document upload support (currently placeholder)
- Implement file storage (S3, etc.) for uploaded documents
- Add email verification
- Implement password reset
- Add user plan management
- Set up CI/CD pipeline


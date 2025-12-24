# Environment Variables Guide

This document explains all environment variables needed for the AI Chatbot Backend.

## Required Variables

### Server Configuration

#### `PORT`
- **Description**: Port number for the Express server
- **Default**: `3000`
- **Example**: `PORT=3000`
- **Required**: No (has default)

#### `NODE_ENV`
- **Description**: Environment mode (development/production)
- **Default**: `development`
- **Example**: `NODE_ENV=production`
- **Required**: No (has default)
- **Note**: Affects error messages and logging behavior

---

### MongoDB

#### `MONGODB_URI`
- **Description**: MongoDB connection string
- **Default**: None
- **Example**: 
  - Local: `mongodb://localhost:27017/ai-chatbot`
  - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/ai-chatbot`
- **Required**: **YES** ⚠️
- **Note**: Server will exit if not provided

---

### JWT Authentication

#### `JWT_SECRET`
- **Description**: Secret key for signing JWT tokens
- **Default**: None
- **Example**: `JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars`
- **Required**: **YES** ⚠️
- **Security**: Use a strong random string (minimum 32 characters) in production
- **Note**: Server will fail if not provided

#### `JWT_EXPIRES_IN`
- **Description**: JWT token expiration time
- **Default**: `7d` (7 days)
- **Example**: `JWT_EXPIRES_IN=7d` or `JWT_EXPIRES_IN=24h`
- **Required**: No (has default)
- **Format**: Uses `ms` format (e.g., `7d`, `24h`, `3600s`)

---

### Redis (for Background Jobs & Socket.io)

#### `REDIS_HOST`
- **Description**: Redis server hostname
- **Default**: `localhost`
- **Example**: `REDIS_HOST=localhost` or `REDIS_HOST=redis.example.com`
- **Required**: No (has default)
- **Note**: Required for BullMQ jobs and Socket.io scaling

#### `REDIS_PORT`
- **Description**: Redis server port
- **Default**: `6379`
- **Example**: `REDIS_PORT=6379`
- **Required**: No (has default)

#### `REDIS_PASSWORD`
- **Description**: Redis password (if required)
- **Default**: Empty (no password)
- **Example**: `REDIS_PASSWORD=your-redis-password`
- **Required**: No (only if Redis requires authentication)

---

### OpenAI API

#### `OPENAI_API_KEY`
- **Description**: Your OpenAI API key for generating embeddings and chat responses
- **Default**: None
- **Example**: `OPENAI_API_KEY=sk-...`
- **Required**: **YES** ⚠️ (for AI features to work)
- **Note**: Get your key from https://platform.openai.com/api-keys
- **Warning**: Without this, AI features will not work

---

### CORS Configuration

#### `CORS_ORIGIN`
- **Description**: Allowed origin for CORS requests
- **Default**: `*` (allows all origins)
- **Example**: 
  - Single: `CORS_ORIGIN=http://localhost:5173`
  - Multiple: `CORS_ORIGIN=http://localhost:5173,https://yourdomain.com`
- **Required**: No (has default)
- **Security**: In production, set to your frontend domain(s)

---

### API URLs (for Widget Script)

#### `API_URL`
- **Description**: Base URL of your API (used in widget script)
- **Default**: `http://localhost:3000`
- **Example**: `API_URL=https://api.yourdomain.com`
- **Required**: No (has default)
- **Note**: Used when generating embeddable widget scripts

#### `WS_URL`
- **Description**: WebSocket URL (used in widget script)
- **Default**: Derived from `API_URL` (replaces http/https with ws/wss)
- **Example**: `WS_URL=wss://api.yourdomain.com`
- **Required**: No (has default)
- **Note**: If not set, automatically derived from `API_URL`

---

### Rate Limiting

#### `RATE_LIMIT_WINDOW_MS`
- **Description**: Time window for rate limiting in milliseconds
- **Default**: `900000` (15 minutes)
- **Example**: `RATE_LIMIT_WINDOW_MS=900000`
- **Required**: No (has default)

#### `RATE_LIMIT_MAX_REQUESTS`
- **Description**: Maximum requests allowed per window
- **Default**: `100`
- **Example**: `RATE_LIMIT_MAX_REQUESTS=100`
- **Required**: No (has default)

---

### Logging

#### `LOG_LEVEL`
- **Description**: Winston logger level (error, warn, info, debug)
- **Default**: `info`
- **Example**: `LOG_LEVEL=debug`
- **Required**: No (has default)
- **Options**: `error`, `warn`, `info`, `debug`

---

### Optional: Vector Database (for Production)

#### `PINECONE_API_KEY`
- **Description**: Pinecone API key for vector search (optional)
- **Default**: Empty
- **Example**: `PINECONE_API_KEY=your-pinecone-key`
- **Required**: No
- **Note**: Only needed if using Pinecone instead of MongoDB for vector search

#### `PINECONE_ENVIRONMENT`
- **Description**: Pinecone environment/region
- **Default**: Empty
- **Example**: `PINECONE_ENVIRONMENT=us-east-1`
- **Required**: No (only if using Pinecone)

#### `PINECONE_INDEX_NAME`
- **Description**: Pinecone index name
- **Default**: Empty
- **Example**: `PINECONE_INDEX_NAME=ai-chatbot-embeddings`
- **Required**: No (only if using Pinecone)

#### `USE_MONGODB_VECTOR_SEARCH`
- **Description**: Enable MongoDB Atlas Vector Search
- **Default**: `false`
- **Example**: `USE_MONGODB_VECTOR_SEARCH=true`
- **Required**: No
- **Note**: Requires MongoDB Atlas with vector search enabled

---

## Quick Setup

### Minimum Required Variables

For basic functionality, you **MUST** set these:

```env
MONGODB_URI=mongodb://localhost:27017/ai-chatbot
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
OPENAI_API_KEY=sk-your-openai-api-key-here
```

### Recommended Setup

For a complete setup with all features:

```env
# Server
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

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key-here

# CORS
CORS_ORIGIN=http://localhost:5173

# API URLs
API_URL=http://localhost:3000
WS_URL=ws://localhost:3000

# Logging
LOG_LEVEL=info
```

### Production Setup

For production, ensure:

1. ✅ Strong `JWT_SECRET` (32+ random characters)
2. ✅ `NODE_ENV=production`
3. ✅ Secure `CORS_ORIGIN` (your frontend domain)
4. ✅ MongoDB Atlas connection string
5. ✅ Redis Cloud or managed Redis
6. ✅ HTTPS URLs for `API_URL` and `WS_URL`
7. ✅ Appropriate rate limits
8. ✅ Vector database (Pinecone or MongoDB Atlas Vector Search)

---

## Getting API Keys

### OpenAI API Key
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Create a new API key
4. Copy and add to `.env`

### MongoDB Atlas (if using cloud)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get connection string from "Connect" → "Connect your application"
4. Replace `<password>` with your database password

### Redis Cloud (if using cloud)
1. Go to https://redis.com/try-free/
2. Create a free database
3. Copy host, port, and password from connection details

---

## Security Notes

⚠️ **Never commit `.env` file to version control!**

- The `.env` file is already in `.gitignore`
- Use different secrets for development and production
- Rotate secrets regularly in production
- Use environment-specific `.env` files (`.env.development`, `.env.production`)


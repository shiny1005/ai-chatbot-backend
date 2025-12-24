import mongoose, { Schema, Document, Types } from "mongoose";

export interface IMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  metadata?: {
    sources?: string[];
    tokensUsed?: number;
  };
}

export interface IConversation extends Document {
  chatbotId: Types.ObjectId;
  visitorId: string; // Session ID or unique visitor identifier
  messages: IMessage[];
  isResolved: boolean;
  resolvedAt?: Date;
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    referrer?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema: Schema = new Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      sources: [String],
      tokensUsed: Number,
    },
  },
  { _id: false }
);

const ConversationSchema: Schema = new Schema(
  {
    chatbotId: {
      type: Schema.Types.ObjectId,
      ref: "Chatbot",
      required: true,
      index: true,
    },
    visitorId: {
      type: String,
      required: true,
    },
    messages: {
      type: [MessageSchema],
      default: [],
    },
    isResolved: {
      type: Boolean,
      default: false,
      index: true,
    },
    resolvedAt: {
      type: Date,
    },
    metadata: {
      userAgent: String,
      ipAddress: String,
      referrer: String,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
ConversationSchema.index({ chatbotId: 1, createdAt: -1 });
ConversationSchema.index({ chatbotId: 1, isResolved: 1 });
ConversationSchema.index({ visitorId: 1 }); // visitorId index

export const Conversation = mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema
);


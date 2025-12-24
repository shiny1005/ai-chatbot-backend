import mongoose, { Schema, Document, Types } from "mongoose";

export type KnowledgeSourceType = "website" | "document" | "faq" | "text";

export interface IContentChunk {
  content: string;
  embedding?: number[];
  metadata?: {
    pageTitle?: string;
    url?: string;
    chunkIndex?: number;
    filePath?: string;
  };
}

export interface IKnowledgeSource extends Document {
  chatbotId: Types.ObjectId;
  type: KnowledgeSourceType;
  source: string; // URL for website, file path for document, etc.
  contentChunks: IContentChunk[];
  status: "pending" | "processing" | "completed" | "failed";
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContentChunkSchema: Schema = new Schema(
  {
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      default: undefined,
    },
    metadata: {
      pageTitle: String,
      url: String,
      chunkIndex: Number,
      filePath: String,
    },
  },
  { _id: false }
);

const KnowledgeSourceSchema: Schema = new Schema(
  {
    chatbotId: {
      type: Schema.Types.ObjectId,
      ref: "Chatbot",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["website", "document", "faq", "text"],
      required: true,
    },
    source: {
      type: String,
      required: true,
    },
    contentChunks: {
      type: [ContentChunkSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
      index: true,
    },
    errorMessage: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
KnowledgeSourceSchema.index({ chatbotId: 1, status: 1 });
KnowledgeSourceSchema.index({ chatbotId: 1, type: 1 });

export const KnowledgeSource = mongoose.model<IKnowledgeSource>(
  "KnowledgeSource",
  KnowledgeSourceSchema
);


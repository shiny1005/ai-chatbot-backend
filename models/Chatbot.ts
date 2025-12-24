import mongoose, { Schema, Document, Types } from "mongoose";

export interface IWidgetSettings {
  primaryColor: string;
  avatarUrl?: string;
  greetingMessage: string;
  position: "bottom-right" | "bottom-left" | "top-right" | "top-left";
  showAvatar: boolean;
}

export interface IChatbot extends Document {
  name: string;
  userId: Types.ObjectId;
  widgetSettings: IWidgetSettings;
  embedCode: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WidgetSettingsSchema: Schema = new Schema(
  {
    primaryColor: {
      type: String,
      default: "#007bff",
      match: [/^#[0-9A-F]{6}$/i, "Primary color must be a valid hex color"],
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    greetingMessage: {
      type: String,
      default: "Hello! How can I help you today?",
      maxlength: [200, "Greeting message cannot exceed 200 characters"],
    },
    position: {
      type: String,
      enum: ["bottom-right", "bottom-left", "top-right", "top-left"],
      default: "bottom-right",
    },
    showAvatar: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const ChatbotSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Chatbot name is required"],
      trim: true,
      maxlength: [100, "Chatbot name cannot exceed 100 characters"],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    widgetSettings: {
      type: WidgetSettingsSchema,
      default: () => ({}),
    },
    embedCode: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user queries
ChatbotSchema.index({ userId: 1, createdAt: -1 });

export const Chatbot = mongoose.model<IChatbot>("Chatbot", ChatbotSchema);


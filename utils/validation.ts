import { z } from "zod";
import { ValidationError } from "./errors";

/**
 * Validation middleware factory
 */
export const validate = (schema: z.ZodSchema) => {
  return (req: any, res: any, next: any) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        }));
        next(new ValidationError(JSON.stringify(errors)));
      } else {
        next(error);
      }
    }
  };
};

// Auth validation schemas
export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Chatbot validation schemas
export const createChatbotSchema = z.object({
  name: z.string().min(1, "Chatbot name is required").max(100, "Name too long"),
  widgetSettings: z
    .object({
      primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid color format"),
      avatarUrl: z.string().url().optional().or(z.literal("")),
      greetingMessage: z.string().max(200, "Message too long"),
      position: z.enum(["bottom-right", "bottom-left", "top-right", "top-left"]),
      showAvatar: z.boolean(),
    })
    .optional(),
});

export const updateChatbotSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  widgetSettings: z
    .object({
      primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i),
      avatarUrl: z.string().url().optional().or(z.literal("")),
      greetingMessage: z.string().max(200),
      position: z.enum(["bottom-right", "bottom-left", "top-right", "top-left"]),
      showAvatar: z.boolean(),
    })
    .optional(),
  isActive: z.boolean().optional(),
});

// Knowledge source validation schemas
export const addKnowledgeSourceSchema = z.object({
  type: z.enum(["website", "document", "faq", "text"]),
  source: z.string().min(1, "Source is required"),
});


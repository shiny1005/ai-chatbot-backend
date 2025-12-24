import { Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { AuthRequest } from "../middleware/auth";
import {
  ValidationError,
  AuthenticationError,
  ConflictError,
} from "../utils/errors";
import { logger } from "../utils/logger";

/**
 * Generate JWT token
 */
const generateToken = (userId: string, email: string): string => {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";

  if (!secret) {
    throw new Error("JWT_SECRET not configured");
  }

  return jwt.sign({ userId, email }, secret, { expiresIn });
};

/**
 * Register a new user
 */
export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ConflictError("User with this email already exists");
    }

    // Create new user
    const user = new User({
      email,
      password,
      name,
      plan: "free",
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id.toString(), user.email);

    logger.info(`New user registered: ${user.email}`);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          plan: user.plan,
        },
        token,
      },
    });
  } catch (error) {
    if (error instanceof ConflictError || error instanceof ValidationError) {
      throw error;
    }
    logger.error(`Registration error: ${error}`);
    throw new Error("Failed to register user");
  }
};

/**
 * Login user
 */
export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Find user with password
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      throw new AuthenticationError("Invalid email or password");
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new AuthenticationError("Invalid email or password");
    }

    // Generate token
    const token = generateToken(user._id.toString(), user.email);

    logger.info(`User logged in: ${user.email}`);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          plan: user.plan,
        },
        token,
      },
    });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      throw error;
    }
    logger.error(`Login error: ${error}`);
    throw new Error("Failed to login");
  }
};

/**
 * Get current user profile
 */
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.userId);
    if (!user) {
      throw new AuthenticationError("User not found");
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          plan: user.plan,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      throw error;
    }
    logger.error(`Get me error: ${error}`);
    throw new Error("Failed to get user profile");
  }
};

/**
 * Logout (client-side token removal, but we can invalidate if needed)
 */
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  // In a stateless JWT system, logout is handled client-side
  // For production, consider implementing token blacklisting with Redis
  logger.info(`User logged out: ${req.user?.email}`);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};


import session from "express-session";
import { Express } from "express";

// Session configuration
export const sessionConfig = {
  secret: process.env.SESSION_SECRET || "infinity-travel-os-secret-key-2025",
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Allow cookies over HTTP in Replit environment
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours for better UX
    sameSite: "lax" as const,
    path: "/" // Ensure cookie is available for all paths
  },
  name: "infinity.session",
  proxy: true // Trust proxy headers from Replit
};

export function setupSession(app: Express) {
  // Trust proxy in all environments (Replit deployment)
  // This is needed for proper rate limiting and X-Forwarded-For header handling
  app.set('trust proxy', 1);
  
  app.use(session(sessionConfig));
}

// Extend session interface
declare module "express-session" {
  interface SessionData {
    userId?: number;
    pendingUserId?: number;
    pendingLogin?: boolean;
  }
}
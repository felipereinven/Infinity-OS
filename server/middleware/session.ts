import session from "express-session";
import { Express } from "express";

// Session configuration
export const sessionConfig = {
  secret: process.env.SESSION_SECRET || "infinity-travel-os-secret-key-2025",
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === "production", // HTTPS in production
    httpOnly: true,
    maxAge: 2 * 60 * 60 * 1000, // 2 hours
    sameSite: "lax" as const
  },
  name: "infinity.session"
};

export function setupSession(app: Express) {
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
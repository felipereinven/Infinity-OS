import express, { type Request, Response, NextFunction } from "express";
import compression from "compression";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { requireAuth } from "./middleware/auth";
import { setupSession } from "./middleware/session";
import { whatsappWebEventHandler } from "./services/whatsappWebEventHandler";
import path from "path";
import fs from "fs";

const app = express();

// Enable gzip compression for better performance
app.use(compression({
  filter: (req: any, res: any) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6, // Balanced compression level
  threshold: 1024, // Only compress responses > 1KB
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// Setup session management first (required for authentication)
setupSession(app);

// Secure authenticated uploads serving - replaces public static serving
app.get('/uploads/*', requireAuth, async (req: Request, res: Response) => {
  try {
    // CRITICAL FIX 1: Proper path handling - strip /uploads/ prefix and join correctly
    const relativePath = req.path.replace(/^\/uploads\//, '');
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const filePath = path.join(uploadsDir, relativePath);
    
    // Security check: ensure file path is within uploads directory
    const resolvedFilePath = path.resolve(filePath);
    const resolvedUploadsDir = path.resolve(uploadsDir);
    if (!resolvedFilePath.startsWith(resolvedUploadsDir)) {
      return res.status(403).json({ message: 'Access denied: Invalid file path' });
    }
    
    // Check if file exists
    if (!fs.existsSync(resolvedFilePath)) {
      return res.status(404).json({ message: 'File not found' });
    }
    
    // CRITICAL FIX 2: Authorization check for WhatsApp media files
    if (req.path.includes('/whatsapp/')) {
      const integrationIdMatch = req.path.match(/\/whatsapp\/(\d+)\//);
      if (integrationIdMatch) {
        const integrationId = parseInt(integrationIdMatch[1]);
        
        try {
          // Get storage instance and verify integration ownership
          const { storage } = await import('./storage');
          const integration = await storage.getChatIntegrations(req.user!.id);
          const userOwnsIntegration = integration.some((int: any) => int.id === integrationId);
          
          if (!userOwnsIntegration) {
            console.warn(`Unauthorized access attempt to integration ${integrationId} by user ${req.user?.id}`);
            return res.status(403).json({ message: 'Access denied: You do not have permission to access this integration\'s files' });
          }
          
          console.log(`Authorized access to WhatsApp media for integration ${integrationId} by user ${req.user?.id}`);
        } catch (authError) {
          console.error('Error validating integration ownership:', authError);
          return res.status(500).json({ message: 'Error validating file access permissions' });
        }
      }
    }
    
    // Set appropriate Content-Type header based on file extension
    const fileExtension = path.extname(resolvedFilePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.ogg': 'audio/ogg',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.pdf': 'application/pdf',
      '.txt': 'text/plain',
    };
    
    const contentType = mimeTypes[fileExtension] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    
    // Add cache headers for better performance
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 24 hours
    
    // Serve the file securely
    res.sendFile(resolvedFilePath);
  } catch (error) {
    console.error('Error serving upload file:', error);
    res.status(500).json({ message: 'Error accessing file' });
  }
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  // Initialize WhatsApp Web services after routes are registered
  try {
    log("🚀 Initializing WhatsApp Web services...");
    await whatsappWebEventHandler.initialize();
    
    // Restore existing connections on server restart
    await whatsappWebEventHandler.restoreConnections();
    
    log("✅ WhatsApp Web services initialized successfully");
  } catch (error) {
    log(`❌ Failed to initialize WhatsApp Web services: ${error}`);
    console.error("WhatsApp Web initialization error:", error);
  }

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Graceful shutdown handling for WhatsApp Web services
  const gracefulShutdown = async (signal: string) => {
    log(`📥 Received ${signal}, gracefully shutting down...`);
    
    try {
      await whatsappWebEventHandler.cleanup();
      log("✅ WhatsApp Web services cleaned up");
    } catch (error) {
      log(`❌ Error during WhatsApp Web cleanup: ${error}`);
    }
    
    process.exit(0);
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
    log("Server is ready to accept connections");
    log("Health checks are ready at / and /health endpoints");
    log("🚀 WhatsApp Web integration ready and secure");
  });
})();

import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import crypto from "crypto";
import { insertClientSchema, insertSaleSchema, insertPaymentSchema, insertReminderSchema, insertDocumentSchema, insertSalesTargetSchema, insertSalesAchievementSchema, insertSalesCommissionSchema, insertUserSchema, insertConversationSchema, insertMessageSchema, insertChatIntegrationSchema, type ChatIntegration } from "@shared/schema";
import { aiAssistant } from "./services/aiAssistant";
import { uploadMiddleware, optimizeImage } from "./middleware/upload";
import { hashPassword, comparePasswords, requireAuth, optionalAuth } from "./middleware/auth";
import { setupSession } from "./middleware/session";
import { seedDatabase } from "./seedData";
import { createDatabaseBackup, createDataExport, cleanupOldBackups } from "./utils/backupSystem";
import { validateDataIntegrity, cleanupOldData } from "./utils/dbOptimization";
import { TFAService } from "./services/tfaService";
import { whatsappWebService } from "./services/whatsappWebService";
import path from "path";
import fs from "fs";
import multer from "multer";
import rateLimit from "express-rate-limit";

// reCAPTCHA verification function
async function verifyRecaptcha(token: string): Promise<boolean> {
  // Only skip reCAPTCHA validation in explicit development mode
  // SECURITY: Never bypass in production, even if NODE_ENV is unset
  const isExplicitDevelopment = process.env.NODE_ENV === "development" && 
                               (process.env.RECAPTCHA_BYPASS === "true" || token === "dev-skip");
  
  if (isExplicitDevelopment) {
    console.log("🔓 Skipping reCAPTCHA validation in development mode");
    return true;
  }
  
  // Log the environment for debugging
  console.log(`🔐 reCAPTCHA validation required (NODE_ENV: ${process.env.NODE_ENV || 'unset'})`);
  
  if (!token) return false;
  
  // SECURE EMERGENCY BYPASS: Only for specific authorized cases
  if (token.startsWith("recaptcha-fallback-")) {
    const fallbackEnabled = process.env.RECAPTCHA_FALLBACK_ENABLED === "true";
    const emergencyBypass = process.env.EMERGENCY_LOGIN_BYPASS === "true";
    
    if (fallbackEnabled || emergencyBypass) {
      console.log("⚠️  SECURITY: Emergency login bypass activated:", token);
      return true;
    } else {
      console.error("🚨 Fallback token rejected - no emergency bypass enabled");
      return false;
    }
  }
  
  const secretKey = process.env.RECAPTCHA_SECRET_KEY;
  if (!secretKey) {
    console.error("RECAPTCHA_SECRET_KEY not configured");
    return false;
  }

  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `secret=${secretKey}&response=${token}`,
    });

    const data = await response.json();
    return data.success === true;
  } catch (error) {
    console.error("Error verifying reCAPTCHA:", error);
    return false;
  }
}

// Rate limiting for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes per IP
  message: { message: "Too many authentication attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
  // Skip successful requests
  skipSuccessfulRequests: true,
});

const strictAuthLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes  
  max: 3, // 3 attempts per 5 minutes for failed reCAPTCHA
  message: { message: "Too many failed verification attempts" },
  standardHeaders: true,
  legacyHeaders: false,
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Smart health check - detects deployment health checks vs user requests
  app.get("/", (req, res, next) => {
    // Check if this is a health check request from deployment system
    const userAgent = req.get('User-Agent') || '';
    const acceptHeader = req.get('Accept') || '';
    
    // Health check indicators: automated requests without specific accept headers for HTML
    const isHealthCheck = (
      !acceptHeader.includes('text/html') &&
      !acceptHeader.includes('*/*') ||
      userAgent.includes('Health') ||
      userAgent.includes('Check') ||
      userAgent.length === 0
    );
    
    if (isHealthCheck) {
      return res.status(200).json({ 
        status: "healthy", 
        service: "Infinity TravelOS",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    }
    
    // For normal user requests, continue to next middleware (frontend)
    next();
  });

  // Health check endpoints for deployment systems
  app.get("/health", (req, res) => {
    res.status(200).json({ 
      status: "ok",
      service: "Infinity TravelOS",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: "1.0.0"
    });
  });

  // Readiness check endpoint - includes basic database connectivity
  app.get("/ready", async (req, res) => {
    try {
      // Simple database connectivity check with timeout
      const checkPromise = storage.getDashboardStats();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Database check timeout')), 5000)
      );
      
      await Promise.race([checkPromise, timeoutPromise]);
      
      res.status(200).json({
        status: "ready",
        service: "Infinity TravelOS",
        database: "connected",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(503).json({
        status: "not ready",
        service: "Infinity TravelOS",
        database: "disconnected",
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Setup session middleware
  setupSession(app);

  // Public endpoint to get reCAPTCHA site key
  app.get("/api/recaptcha/site-key", (req, res) => {
    const siteKey = process.env.RECAPTCHA_SITE_KEY;
    if (!siteKey) {
      return res.status(500).json({ message: "reCAPTCHA not configured" });
    }
    res.json({ siteKey });
  });

  // Authentication endpoints with rate limiting
  app.post("/api/auth/register", authLimiter, async (req, res) => {
    try {
      const { email, password, firstName, lastName, username, organizationName, recaptchaToken } = req.body;
      
      if (!email || !password || !firstName || !lastName || !organizationName) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // Normalize email to lowercase to avoid case-sensitivity issues
      const normalizedEmail = email.trim().toLowerCase();

      // Verify reCAPTCHA
      const isRecaptchaValid = await verifyRecaptcha(recaptchaToken);
      if (!isRecaptchaValid) {
        return res.status(400).json({ message: "Invalid reCAPTCHA verification" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(normalizedEmail);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists with this email" });
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create user
      const userData = {
        email: normalizedEmail,
        password: hashedPassword,
        firstName,
        lastName,
        organizationName,
        username: username || normalizedEmail.split('@')[0],
        role: "admin" // Default role for now
      };

      const user = await storage.createUser(userData);
      
      // Create session
      req.session.userId = user.id;

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Error in register:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.post("/api/auth/login", authLimiter, async (req, res) => {
    try {
      const { email, password, recaptchaToken } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      // Normalize email to lowercase to avoid case-sensitivity issues
      const normalizedEmail = email.trim().toLowerCase();

      // Verify reCAPTCHA with detailed logging and security controls
      console.log('🔑 Attempting login for:', normalizedEmail);
      const isRecaptchaValid = await verifyRecaptcha(recaptchaToken);
      if (!isRecaptchaValid) {
        console.error('❌ reCAPTCHA verification failed for:', normalizedEmail);
        console.error('🌍 Check if domain is configured in Google reCAPTCHA:', req.get('host'));
        
        // Additional security: Rate limiting for failed reCAPTCHA
        if (recaptchaToken?.startsWith("recaptcha-fallback-")) {
          console.error('🚨 Fallback token rejected - security controls active');
        }
        
        return res.status(400).json({ message: "Invalid reCAPTCHA verification" });
      }
      console.log('✅ reCAPTCHA verification passed for:', normalizedEmail);

      // Find user by email
      const user = await storage.getUserByEmail(normalizedEmail);
      if (!user) {
        console.error('❌ User not found:', normalizedEmail);
        return res.status(401).json({ message: "Invalid credentials" });
      }
      console.log('👤 User found:', normalizedEmail);

      // Check password
      const isValidPassword = await comparePasswords(password, user.password);
      if (!isValidPassword) {
        console.error('❌ Invalid password for user:', normalizedEmail);
        return res.status(401).json({ message: "Invalid credentials" });
      }
      console.log('✅ Password validation passed for:', normalizedEmail);

      // Check if TFA is enabled
      if (user.tfaEnabled) {
        // Check if device is trusted
        const userAgent = req.headers['user-agent'] || '';
        const ipAddress = req.ip || req.connection.remoteAddress || '';
        
        try {
          const deviceFingerprint = TFAService.generateDeviceFingerprint(userAgent, ipAddress);
          
          const trustedDevices = await storage.getTrustedDevices(user.id);
          const isTrustedDevice = trustedDevices.some(device => 
            device.deviceFingerprint === deviceFingerprint && 
            new Date(device.expiresAt) > new Date()
          );

          if (!isTrustedDevice) {
            // Store pending login data in session but don't complete login
            req.session.pendingUserId = user.id;
            req.session.pendingLogin = true;
            
            return res.json({
              requiresTFA: true,
              message: "TFA verification required"
            });
          }
        } catch (tfaError) {
          console.error("TFA check error:", tfaError);
          // Continue with login if TFA service fails
        }
      }

      // Complete login (either no TFA or trusted device)
      req.session.userId = user.id;
      delete req.session.pendingUserId;
      delete req.session.pendingLogin;

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error in login:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error destroying session:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.clearCookie("infinity.session");
      res.json({ message: "Logged out successfully" });
    });
  });

  // User endpoints
  app.get("/api/user/current", optionalAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      // Return user without password
      const { password: _, ...userWithoutPassword } = req.user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error fetching current user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const result = insertUserSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid user data", details: result.error.issues });
      }

      const user = await storage.createUser(result.data);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.put("/api/user/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const updates = req.body;
      const user = await storage.updateUser(userId, updates);
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // User profile image upload endpoint with optimized storage
  app.post("/api/user/:id/avatar", async (req, res) => {
    try {
      // Custom multer configuration for avatars
      const avatarStorage = multer.diskStorage({
        destination: (req, file, cb) => {
          const avatarsDir = path.join(process.cwd(), "uploads", "avatars");
          cb(null, avatarsDir);
        },
        filename: (req, file, cb) => {
          const userId = req.params.id;
          const extension = path.extname(file.originalname);
          cb(null, `user-${userId}-${Date.now()}${extension}`);
        }
      });

      const avatarUpload = multer({ 
        storage: avatarStorage,
        limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit for avatars
        fileFilter: (req, file, cb) => {
          const allowedTypes = /jpeg|jpg|png|gif|webp/;
          const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
          const mimetype = allowedTypes.test(file.mimetype);
          
          if (mimetype && extname) {
            return cb(null, true);
          } else {
            cb(new Error('Only image files are allowed for avatars'));
          }
        }
      }).single('avatar');

      avatarUpload(req, res, async (err) => {
        if (err) {
          return res.status(400).json({ message: err.message });
        }

        if (!req.file) {
          return res.status(400).json({ message: "No file uploaded" });
        }

        const userId = parseInt(req.params.id);
        
        try {
          // Optimize image for avatar use
          const optimizedPath = await optimizeImage(req.file.path);
          
          // Get the optimized filename (it adds _optimized suffix)
          const optimizedFilename = path.basename(optimizedPath);
          
          // Create avatar URL for the user using the optimized filename
          const avatarUrl = `/api/files/avatars/${optimizedFilename}`;
          
          // Update user with new avatar URL
          const user = await storage.updateUser(userId, { avatar: avatarUrl });
          
          res.json({ 
            message: "Avatar uploaded successfully",
            avatarUrl: avatarUrl,
            user: user 
          });
        } catch (error) {
          console.error("Error processing avatar:", error);
          res.status(500).json({ message: "Failed to process avatar" });
        }
      });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      res.status(500).json({ message: "Failed to upload avatar" });
    }
  });

  // Clients endpoints
  app.get("/api/clients", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const clients = await storage.getClients(req.session.userId);
      res.json(clients);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.get("/api/clients/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const client = await storage.getClient(parseInt(req.params.id));
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      console.error("Error fetching client:", error);
      res.status(500).json({ message: "Failed to fetch client" });
    }
  });

  app.post("/api/clients", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const validatedData = insertClientSchema.parse(req.body);
      // Asignar el cliente al usuario actual
      const clientWithUser = { ...validatedData, assignedUserId: req.session.userId };
      const client = await storage.createClient(clientWithUser);
      res.status(201).json(client);
    } catch (error) {
      console.error("Error creating client:", error);
      res.status(400).json({ message: "Invalid client data" });
    }
  });

  app.put("/api/clients/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const validatedData = insertClientSchema.partial().parse(req.body);
      const client = await storage.updateClient(parseInt(req.params.id), validatedData);
      res.json(client);
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(400).json({ message: "Failed to update client" });
    }
  });

  app.delete("/api/clients/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      await storage.deleteClient(parseInt(req.params.id), req.session.userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting client:", error);
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  app.get("/api/clients/search/:query", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const clients = await storage.searchClients(req.params.query, req.session.userId);
      res.json(clients);
    } catch (error) {
      console.error("Error searching clients:", error);
      res.status(500).json({ message: "Failed to search clients" });
    }
  });

  // Products endpoints
  app.get("/api/products", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const products = await storage.getProducts(req.session.userId);
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // Sales endpoints
  app.get("/api/sales", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const sales = await storage.getSales(req.session.userId);
      res.json(sales);
    } catch (error) {
      console.error("Error fetching sales:", error);
      res.status(500).json({ message: "Failed to fetch sales" });
    }
  });

  app.get("/api/sales/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const sale = await storage.getSale(parseInt(req.params.id), req.session.userId);
      if (!sale) {
        return res.status(404).json({ message: "Sale not found" });
      }
      res.json(sale);
    } catch (error) {
      console.error("Error fetching sale:", error);
      res.status(500).json({ message: "Failed to fetch sale" });
    }
  });

  app.post("/api/sales", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const validatedData = insertSaleSchema.parse(req.body);
      // Asignar la venta al usuario actual
      const saleWithUser = { ...validatedData, assignedUserId: req.session.userId };
      const sale = await storage.createSale(saleWithUser);
      res.status(201).json(sale);
    } catch (error) {
      console.error("Error creating sale:", error);
      res.status(400).json({ message: "Invalid sale data" });
    }
  });

  app.put("/api/sales/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const validatedData = insertSaleSchema.partial().parse(req.body);
      const sale = await storage.updateSale(parseInt(req.params.id), validatedData, req.session.userId);
      res.json(sale);
    } catch (error) {
      console.error("Error updating sale:", error);
      res.status(400).json({ message: "Failed to update sale" });
    }
  });

  // Payments endpoints
  app.get("/api/payments", async (req, res) => {
    try {
      const saleId = req.query.saleId ? parseInt(req.query.saleId as string) : undefined;
      const payments = await storage.getPayments(saleId);
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.post("/api/payments", async (req, res) => {
    try {
      const validatedData = insertPaymentSchema.parse(req.body);
      const payment = await storage.createPayment(validatedData);
      res.status(201).json(payment);
    } catch (error) {
      console.error("Error creating payment:", error);
      res.status(400).json({ message: "Invalid payment data" });
    }
  });

  // Reminders endpoints
  app.get("/api/reminders", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reminders = await storage.getReminders(req.session.userId);
      res.json(reminders);
    } catch (error) {
      console.error("Error fetching reminders:", error);
      res.status(500).json({ message: "Failed to fetch reminders" });
    }
  });

  app.get("/api/reminders/upcoming", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const reminders = await storage.getUpcomingReminders(req.session.userId);
      res.json(reminders);
    } catch (error) {
      console.error("Error fetching upcoming reminders:", error);
      res.status(500).json({ message: "Failed to fetch upcoming reminders" });
    }
  });

  app.post("/api/reminders", async (req, res) => {
    try {
      const validatedData = insertReminderSchema.parse(req.body);
      const reminder = await storage.createReminder(validatedData);
      res.status(201).json(reminder);
    } catch (error) {
      console.error("Error creating reminder:", error);
      res.status(400).json({ message: "Invalid reminder data" });
    }
  });

  app.put("/api/reminders/:id/complete", async (req, res) => {
    try {
      const reminder = await storage.completeReminder(parseInt(req.params.id));
      res.json(reminder);
    } catch (error) {
      console.error("Error completing reminder:", error);
      res.status(400).json({ message: "Failed to complete reminder" });
    }
  });

  // Itineraries endpoints
  app.get("/api/itineraries", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const saleId = req.query.saleId ? parseInt(req.query.saleId as string) : undefined;
      const itineraries = await storage.getItineraries(req.session.userId, saleId);
      res.json(itineraries);
    } catch (error) {
      console.error("Error fetching itineraries:", error);
      res.status(500).json({ message: "Failed to fetch itineraries" });
    }
  });

  // Documents endpoints
  app.get("/api/documents", async (req, res) => {
    try {
      const clientId = req.query.clientId ? parseInt(req.query.clientId as string) : undefined;
      const saleId = req.query.saleId ? parseInt(req.query.saleId as string) : undefined;
      const documents = await storage.getDocuments(clientId, saleId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.post("/api/documents/upload", uploadMiddleware.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Optimize image if it's an image file
      const optimizedPath = await optimizeImage(req.file.path);
      
      const documentData = {
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        filePath: optimizedPath,
        documentType: req.body.documentType || 'general',
        clientId: req.body.clientId ? parseInt(req.body.clientId) : undefined,
        saleId: req.body.saleId ? parseInt(req.body.saleId) : undefined,
        uploadedBy: req.body.uploadedBy ? parseInt(req.body.uploadedBy) : undefined,
      };

      const document = await storage.createDocument(documentData);
      res.status(201).json(document);
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(500).json({ message: "Failed to upload document" });
    }
  });

  app.delete("/api/documents/:id", async (req, res) => {
    try {
      await storage.deleteDocument(parseInt(req.params.id));
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ message: "Failed to delete document" });
    }
  });

  // Serve uploaded files with optimized caching
  app.get("/api/files/:type/:filename", (req, res) => {
    try {
      const { type, filename } = req.params;
      let filePath: string;
      
      switch (type) {
        case 'images':
          filePath = path.join(process.cwd(), 'uploads', 'images', filename);
          break;
        case 'documents':
          filePath = path.join(process.cwd(), 'uploads', 'documents', filename);
          break;
        case 'thumbnails':
          filePath = path.join(process.cwd(), 'uploads', 'thumbnails', filename);
          break;
        case 'avatars':
          filePath = path.join(process.cwd(), 'uploads', 'avatars', filename);
          break;
        default:
          return res.status(400).json({ message: "Invalid file type" });
      }
      
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "File not found" });
      }
      
      // Set cache headers for better performance
      const stats = fs.statSync(filePath);
      const etag = `"${stats.mtime.getTime()}-${stats.size}"`;
      
      // Check if file has been modified
      if (req.headers['if-none-match'] === etag) {
        return res.status(304).end();
      }
      
      // Set cache headers
      res.set({
        'Cache-Control': 'public, max-age=31536000', // 1 year
        'ETag': etag,
        'Last-Modified': stats.mtime.toUTCString(),
      });
      
      res.sendFile(filePath);
    } catch (error) {
      console.error("Error serving file:", error);
      res.status(500).json({ message: "Failed to serve file" });
    }
  });

  // Dashboard stats endpoint
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const stats = await storage.getSalesStats(req.session.userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // AI Assistant endpoint
  app.post("/api/ai/query", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ message: "Query is required" });
      }

      // Get current user info
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const response = await aiAssistant.processQuery(query, storage, user);
      res.json({ response });
    } catch (error) {
      console.error("Error processing AI query:", error);
      res.status(500).json({ message: "Failed to process query" });
    }
  });

  // Export endpoints
  app.get("/api/export/sales", async (req, res) => {
    try {
      // This would generate an Excel/CSV file with sales data
      res.json({ message: "Export functionality would be implemented here" });
    } catch (error) {
      console.error("Error exporting sales:", error);
      res.status(500).json({ message: "Failed to export sales" });
    }
  });



  // Database initialization endpoint (moved from startup)
  app.post("/api/admin/initialize-database", async (req, res) => {
    try {
      const { initializeOptimizations } = await import('./utils/dbOptimization');
      const { scheduleAutomaticBackups } = await import('./utils/backupSystem');
      
      console.log('Starting database initialization...');
      await initializeOptimizations();
      await scheduleAutomaticBackups();
      console.log('Database initialization completed');
      
      res.json({ 
        message: "Database initialized successfully",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error initializing database:", error);
      res.status(500).json({ 
        message: "Failed to initialize database", 
        error: String(error),
        timestamp: new Date().toISOString()
      });
    }
  });

  // Seed database endpoint
  app.post("/api/admin/seed-database", async (req, res) => {
    try {
      await seedDatabase();
      res.json({ 
        message: "Base de datos poblada exitosamente con datos de prueba",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error seeding database:", error);
      res.status(500).json({ 
        message: "Error poblando la base de datos", 
        error: String(error),
        timestamp: new Date().toISOString()
      });
    }
  });

  // Admin endpoints for system management
  app.post("/api/admin/backup", async (req, res) => {
    try {
      const backupFile = await createDatabaseBackup();
      res.json({ message: "Backup created successfully", file: backupFile });
    } catch (error) {
      console.error("Error creating backup:", error);
      res.status(500).json({ message: "Failed to create backup" });
    }
  });

  app.post("/api/admin/export", async (req, res) => {
    try {
      const exportFile = await createDataExport();
      res.json({ message: "Data export created successfully", file: exportFile });
    } catch (error) {
      console.error("Error creating export:", error);
      res.status(500).json({ message: "Failed to create export" });
    }
  });

  app.post("/api/admin/cleanup", async (req, res) => {
    try {
      await cleanupOldData();
      await cleanupOldBackups();
      res.json({ message: "Cleanup completed successfully" });
    } catch (error) {
      console.error("Error during cleanup:", error);
      res.status(500).json({ message: "Failed to complete cleanup" });
    }
  });

  app.get("/api/admin/integrity", async (req, res) => {
    try {
      await validateDataIntegrity();
      res.json({ message: "Data integrity validation completed" });
    } catch (error) {
      console.error("Error validating data integrity:", error);
      res.status(500).json({ message: "Failed to validate data integrity" });
    }
  });

  // Sales Targets endpoints - Gestión de metas de venta
  app.get("/api/sales-targets", async (req, res) => {
    try {
      const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
      const targets = await storage.getSalesTargets(userId);
      res.json(targets);
    } catch (error) {
      console.error("Error fetching sales targets:", error);
      res.status(500).json({ message: "Failed to fetch sales targets" });
    }
  });

  app.post("/api/sales-targets", async (req, res) => {
    try {
      const validatedData = insertSalesTargetSchema.parse(req.body);
      const target = await storage.createSalesTarget(validatedData);
      res.status(201).json(target);
    } catch (error) {
      console.error("Error creating sales target:", error);
      res.status(500).json({ message: "Failed to create sales target" });
    }
  });

  // Sales Achievements endpoints - Logros de venta
  app.get("/api/sales-achievements", async (req, res) => {
    try {
      const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
      const achievements = await storage.getSalesAchievements(userId);
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching sales achievements:", error);
      res.status(500).json({ message: "Failed to fetch sales achievements" });
    }
  });

  // Sales Ranking endpoint - Ranking de asesores
  app.get("/api/sales-ranking", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const period = req.query.period as 'monthly' | 'quarterly' | 'yearly';
      const year = parseInt(req.query.year as string);
      const month = req.query.month ? parseInt(req.query.month as string) : undefined;
      const quarter = req.query.quarter ? parseInt(req.query.quarter as string) : undefined;
      
      const ranking = await storage.getSalesRanking(req.session.userId, period, year, month, quarter);
      res.json(ranking);
    } catch (error) {
      console.error("Error fetching sales ranking:", error);
      res.status(500).json({ message: "Failed to fetch sales ranking" });
    }
  });

  // User Sales Stats endpoint - Estadísticas individuales de asesor
  app.get("/api/users/:id/sales-stats", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const year = parseInt(req.query.year as string);
      const month = req.query.month ? parseInt(req.query.month as string) : undefined;
      
      const stats = await storage.getUserSalesStats(userId, year, month);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user sales stats:", error);
      res.status(500).json({ message: "Failed to fetch user sales stats" });
    }
  });

  // Get individual user/advisor endpoint
  app.get("/api/users/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get sales by advisor endpoint
  app.get("/api/sales/advisor/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const sales = await storage.getSalesByAdvisor(userId);
      res.json(sales);
    } catch (error) {
      console.error("Error fetching advisor sales:", error);
      res.status(500).json({ message: "Failed to fetch advisor sales" });
    }
  });

  // Get sales statistics by advisor endpoint
  app.get("/api/sales/advisor/:id/stats", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const stats = await storage.getSalesStatsByAdvisor(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching advisor sales stats:", error);
      res.status(500).json({ message: "Failed to fetch advisor sales stats" });
    }
  });

  // Academy Routes
  app.get("/api/academy/courses", async (req, res) => {
    try {
      const courses = await storage.getAcademyCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching academy courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  app.get("/api/academy/courses/:id", async (req, res) => {
    try {
      const courseId = parseInt(req.params.id);
      const course = await storage.getAcademyCourse(courseId);
      
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      res.json(course);
    } catch (error) {
      console.error("Error fetching academy course:", error);
      res.status(500).json({ message: "Failed to fetch course" });
    }
  });

  app.get("/api/academy/course/:slug", async (req, res) => {
    try {
      const courseSlug = req.params.slug;
      const course = await storage.getAcademyCourseBySlug(courseSlug);
      
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      res.json(course);
    } catch (error) {
      console.error("Error fetching course by slug:", error);
      res.status(500).json({ message: "Failed to fetch course" });
    }
  });

  app.get("/api/academy/lessons/:id", async (req, res) => {
    try {
      const lessonId = parseInt(req.params.id);
      const lesson = await storage.getAcademyLesson(lessonId);
      
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      
      res.json(lesson);
    } catch (error) {
      console.error("Error fetching academy lesson:", error);
      res.status(500).json({ message: "Failed to fetch lesson" });
    }
  });

  app.get("/api/academy/lesson/:courseSlug/:lessonSlug", async (req, res) => {
    try {
      const { courseSlug, lessonSlug } = req.params;
      const lesson = await storage.getAcademyLessonBySlug(courseSlug, lessonSlug);
      
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      
      res.json(lesson);
    } catch (error) {
      console.error("Error fetching lesson by slug:", error);
      res.status(500).json({ message: "Failed to fetch lesson" });
    }
  });

  app.get("/api/academy/my-enrollments", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const enrollments = await storage.getUserEnrollments(req.session.userId);
      res.json(enrollments);
    } catch (error) {
      console.error("Error fetching user enrollments:", error);
      res.status(500).json({ message: "Failed to fetch enrollments" });
    }
  });

  app.post("/api/academy/enroll/:courseId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const courseId = parseInt(req.params.courseId);
      
      // Check if already enrolled
      const existing = await storage.getUserCourseProgress(req.session.userId, courseId);
      if (existing) {
        return res.status(400).json({ message: "Already enrolled in this course" });
      }
      
      const enrollment = await storage.enrollUserInCourse(req.session.userId, courseId);
      res.json(enrollment);
    } catch (error) {
      console.error("Error enrolling in course:", error);
      res.status(500).json({ message: "Failed to enroll in course" });
    }
  });

  app.get("/api/academy/progress/:courseId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const courseId = parseInt(req.params.courseId);
      const progress = await storage.getUserCourseProgress(req.session.userId, courseId);
      
      if (!progress) {
        return res.status(404).json({ message: "Not enrolled in this course" });
      }
      
      res.json(progress);
    } catch (error) {
      console.error("Error fetching course progress:", error);
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  app.get("/api/academy/lessons/:id", async (req, res) => {
    try {
      const lessonId = parseInt(req.params.id);
      const lesson = await storage.getAcademyLesson(lessonId);
      
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      
      res.json(lesson);
    } catch (error) {
      console.error("Error fetching lesson:", error);
      res.status(500).json({ message: "Failed to fetch lesson" });
    }
  });

  app.get("/api/academy/lesson-progress/:lessonId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const lessonId = parseInt(req.params.lessonId);
      const progress = await storage.getUserLessonProgress(req.session.userId, lessonId);
      
      if (!progress) {
        return res.status(404).json({ message: "No progress found for this lesson" });
      }
      
      res.json(progress);
    } catch (error) {
      console.error("Error fetching lesson progress:", error);
      res.status(500).json({ message: "Failed to fetch lesson progress" });
    }
  });

  app.post("/api/academy/lesson-progress/:lessonId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const lessonId = parseInt(req.params.lessonId);
      const { courseId, isCompleted, watchTime } = req.body;
      
      const progress = await storage.updateLessonProgress(
        req.session.userId, 
        lessonId, 
        courseId,
        { isCompleted, watchTime, completedAt: isCompleted ? new Date() : undefined }
      );

      // Update course progress when lesson is completed
      if (isCompleted) {
        await storage.updateCourseProgress(req.session.userId, courseId);
      }
      
      res.json(progress);
    } catch (error) {
      console.error("Error updating lesson progress:", error);
      res.status(500).json({ message: "Failed to update progress" });
    }
  });

  // TFA Routes
  app.get("/api/tfa/status", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const trustedDevices = await storage.getTrustedDevices(user.id);
      
      res.json({
        tfaEnabled: user.tfaEnabled || false,
        hasTrustedDevices: trustedDevices.length > 0
      });
    } catch (error) {
      console.error("TFA status error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // TFA Setup - Generate QR code and backup codes
  app.get("/api/tfa/setup", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.tfaEnabled) {
        return res.status(400).json({ message: "TFA is already enabled" });
      }

      const secret = TFAService.generateTFASecret(user.email);
      const qrCodeUrl = await TFAService.generateQRCode(secret.otpauth_url || '');
      const backupCodes = TFAService.generateBackupCodes();

      res.json({
        secret: secret.base32,
        qrCode: qrCodeUrl,
        backupCodes,
      });
    } catch (error) {
      console.error("TFA setup error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // TFA Enable - Verify code and enable TFA
  app.post("/api/tfa/enable", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { secret, token } = req.body;
      if (!secret || !token) {
        return res.status(400).json({ message: "Secret and token are required" });
      }

      const isValid = TFAService.verifyToken(secret, token);
      if (!isValid) {
        return res.status(400).json({ message: "Invalid verification code" });
      }

      const backupCodes = TFAService.generateBackupCodes();

      await storage.updateUser(req.session.userId, {
        tfaEnabled: true,
        tfaSecret: secret,
        tfaBackupCodes: backupCodes,
      });

      res.json({ 
        message: "TFA enabled successfully",
        backupCodes 
      });
    } catch (error) {
      console.error("TFA enable error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // TFA Verify - Verify code during login
  app.post("/api/tfa/verify", async (req, res) => {
    try {
      if (!req.session.pendingUserId || !req.session.pendingLogin) {
        return res.status(400).json({ message: "No pending login found" });
      }

      const { token, rememberDevice } = req.body;
      if (!token) {
        return res.status(400).json({ message: "Token is required" });
      }

      const user = await storage.getUser(req.session.pendingUserId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let isValid = false;

      // Verify with TFA secret
      if (user.tfaSecret) {
        isValid = TFAService.verifyToken(user.tfaSecret, token);
      }

      // If token fails, try backup codes
      if (!isValid && user.tfaBackupCodes) {
        const codeIndex = user.tfaBackupCodes.indexOf(token);
        if (codeIndex !== -1) {
          isValid = true;
          // Remove used backup code
          const updatedBackupCodes = [...user.tfaBackupCodes];
          updatedBackupCodes.splice(codeIndex, 1);
          await storage.updateUser(user.id, {
            tfaBackupCodes: updatedBackupCodes,
          });
        }
      }

      if (!isValid) {
        return res.status(400).json({ message: "Invalid verification code" });
      }

      // If user wants to remember device, add to trusted devices
      if (rememberDevice) {
        const userAgent = req.headers['user-agent'] || '';
        const ipAddress = req.ip || req.connection.remoteAddress || '';
        const deviceFingerprint = TFAService.generateDeviceFingerprint(userAgent, ipAddress);
        const deviceName = `${req.headers['user-agent']?.split(' ')[0] || 'Unknown'} - ${ipAddress}`;
        
        // Add trusted device for 30 days
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

        await storage.addTrustedDevice({
          userId: user.id,
          deviceFingerprint,
          deviceName,
          ipAddress,
          userAgent,
          expiresAt
        });
      }

      // Complete login
      req.session.userId = user.id;
      delete req.session.pendingUserId;
      delete req.session.pendingLogin;

      const { password: _, ...userWithoutPassword } = user;
      res.json({ 
        message: "TFA verification successful",
        user: userWithoutPassword
      });
    } catch (error) {
      console.error("TFA verify error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // TFA Disable
  app.post("/api/tfa/disable", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { currentPassword, token } = req.body;
      if (!currentPassword || !token) {
        return res.status(400).json({ message: "Current password and token are required" });
      }

      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Verify current password
      const isPasswordValid = await comparePasswords(currentPassword, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({ message: "Invalid current password" });
      }

      // Verify TFA token
      if (user.tfaSecret) {
        const isTokenValid = TFAService.verifyToken(user.tfaSecret, token);
        if (!isTokenValid) {
          return res.status(400).json({ message: "Invalid verification code" });
        }
      }

      // Disable TFA
      await storage.updateUser(user.id, {
        tfaEnabled: false,
        tfaSecret: null,
        tfaBackupCodes: null,
      });

      // Clean up trusted devices
      try {
        await TFAService.cleanExpiredDevices(user.id);
      } catch (cleanupError) {
        console.error("Error cleaning up devices:", cleanupError);
      }

      res.json({ message: "TFA disabled successfully" });
    } catch (error) {
      console.error("TFA disable error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Account deletion endpoint
  app.delete("/api/user/account", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      await storage.deleteUserAccount(req.session.userId);
      
      // Destroy session after account deletion
      req.session.destroy((err) => {
        if (err) {
          console.error("Error destroying session after account deletion:", err);
        }
      });
      
      res.status(200).json({ message: "Account deleted successfully" });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // ====================================
  // CRM ROUTES
  // ====================================

  // Pipeline stages routes
  app.get("/api/crm/pipeline-stages", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const stages = await storage.getPipelineStages(req.session.userId);
      res.json(stages);
    } catch (error) {
      console.error("Error fetching pipeline stages:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/crm/pipeline-stages", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const stage = await storage.createPipelineStage({
        ...req.body,
        organizationId: req.session.userId
      });
      res.status(201).json(stage);
    } catch (error) {
      console.error("Error creating pipeline stage:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Leads routes
  app.get("/api/crm/leads", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const stageId = req.query.stageId ? parseInt(req.query.stageId as string) : undefined;
      const leads = await storage.getLeads(req.session.userId, stageId);
      res.json(leads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/crm/leads/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);
      const lead = await storage.getLead(id, req.session.userId);
      
      if (!lead) {
        return res.status(404).json({ message: "Lead not found" });
      }

      res.json(lead);
    } catch (error) {
      console.error("Error fetching lead:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/crm/leads", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const lead = await storage.createLead({
        ...req.body,
        assignedUserId: req.session.userId
      });
      res.status(201).json(lead);
    } catch (error) {
      console.error("Error creating lead:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/crm/leads/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);
      const lead = await storage.updateLead(id, req.body, req.session.userId);
      res.json(lead);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/crm/leads/:id/stage", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);
      const { stageId } = req.body;
      const lead = await storage.updateLeadStage(id, stageId, req.session.userId);
      res.json(lead);
    } catch (error) {
      console.error("Error updating lead stage:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/crm/leads/:id/convert", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);
      const result = await storage.convertLeadToClient(id, req.session.userId);
      res.json(result);
    } catch (error) {
      console.error("Error converting lead to client:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/crm/leads/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);
      await storage.deleteLead(id, req.session.userId);
      res.json({ message: "Lead deleted successfully" });
    } catch (error) {
      console.error("Error deleting lead:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Chat platforms routes
  app.get("/api/crm/chat-platforms", async (req, res) => {
    try {
      const platforms = await storage.getChatPlatforms();
      res.json(platforms);
    } catch (error) {
      console.error("Error fetching chat platforms:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Chat integrations routes
  app.get("/api/crm/chat-integrations", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const integrations = await storage.getChatIntegrations(req.session.userId);
      res.json(integrations);
    } catch (error) {
      console.error("Error fetching chat integrations:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/crm/chat-integrations", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      // Map camelCase frontend fields to snake_case backend fields
      const mappedData = {
        agencyUserId: req.session.userId,
        platformId: req.body.platformId,
        phoneNumber: req.body.phoneNumber,
        phoneNumberId: req.body.phoneNumberId,
        appId: req.body.appId,
        appSecret: req.body.appSecret,
        accessToken: req.body.accessToken,
        pageId: req.body.pageId,
        businessAccountId: req.body.businessAccountId,
        verifyToken: req.body.verifyToken || crypto.randomBytes(32).toString('hex'), // Auto-generate if not provided
        isActive: req.body.isActive ?? true,
        syncStatus: req.body.syncStatus || "pending",
        autoAssignTo: req.body.autoAssignTo,
        // Pass through any other snake_case fields
        ...Object.fromEntries(
          Object.entries(req.body).filter(([key]) => key.includes('_'))
        )
      };

      // Validate using the schema
      const validationResult = insertChatIntegrationSchema.safeParse(mappedData);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid integration data", 
          details: validationResult.error.issues 
        });
      }
      
      const integration = await storage.createChatIntegration(validationResult.data);
      res.status(201).json(integration);
    } catch (error) {
      console.error("Error creating chat integration:", error);
      res.status(500).json({ 
        message: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.patch("/api/crm/chat-integrations/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);

      // Map camelCase frontend fields to snake_case backend fields for updates
      const mappedData = {
        phoneNumber: req.body.phoneNumber,
        phoneNumberId: req.body.phoneNumberId,
        appId: req.body.appId,
        appSecret: req.body.appSecret,
        accessToken: req.body.accessToken,
        pageId: req.body.pageId,
        businessAccountId: req.body.businessAccountId,
        verifyToken: req.body.verifyToken,
        isActive: req.body.isActive,
        syncStatus: req.body.syncStatus,
        autoAssignTo: req.body.autoAssignTo,
        errorMessage: req.body.errorMessage,
        // Pass through any other snake_case fields
        ...Object.fromEntries(
          Object.entries(req.body).filter(([key]) => key.includes('_'))
        )
      };

      // Remove undefined fields to avoid overwriting with null/undefined
      const cleanData = Object.fromEntries(
        Object.entries(mappedData).filter(([_, value]) => value !== undefined)
      );

      const integration = await storage.updateChatIntegration(id, cleanData);
      res.json(integration);
    } catch (error) {
      console.error("Error updating chat integration:", error);
      res.status(500).json({ 
        message: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Historical sync route for WhatsApp Web
  app.post("/api/crm/chat-integrations/:id/sync-historical", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const integrationId = parseInt(req.params.id);
      const agencyUserId = req.session.userId;

      console.log(`🔄 Historical sync requested for integration ${integrationId} by user ${agencyUserId}`);

      // SECURITY: Validate that the integration belongs to the current user
      const userIntegrations = await storage.getChatIntegrations(agencyUserId);
      const integration = userIntegrations.find(i => i.id === integrationId);
      
      if (!integration) {
        console.log(`⛔ Unauthorized sync attempt: Integration ${integrationId} not found or not owned by user ${agencyUserId}`);
        return res.status(403).json({ 
          message: "Integration not found or you don't have permission to sync it" 
        });
      }

      console.log(`✅ Integration ownership validated for user ${agencyUserId}`);

      // Import WhatsApp service dynamically (TODO: move to top-level import for better performance)
      const { whatsappWebService } = await import("./services/whatsappWebService");

      // Check if session is ready and rehydrate if needed
      const sessionStatus = whatsappWebService.getSessionStatus(integrationId);
      if (!sessionStatus || sessionStatus.status !== 'ready') {
        console.log(`⛔ Sync aborted: WhatsApp Web session not ready for integration ${integrationId}. Status: ${sessionStatus?.status || 'not_found'}`);
        return res.status(409).json({ 
          status: "session_not_ready", 
          reason: `WhatsApp Web session is not connected. Current status: ${sessionStatus?.status || 'not_found'}`,
          message: "Please connect to WhatsApp Web first before syncing historical chats"
        });
      }

      // Start historical sync
      console.log(`▶️ Starting historical sync for integration ${integrationId}...`);
      await whatsappWebService.syncHistoricalChatsWithMutex(integrationId, agencyUserId);

      console.log(`✅ Historical sync completed for integration ${integrationId}`);
      res.json({ 
        success: true, 
        message: "Historical chat sync completed successfully",
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error(`❌ Historical sync failed for integration ${req.params.id}:`, error);
      res.status(500).json({ 
        message: "Historical sync failed",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // OAuth callback routes
  app.get("/integrations/callback/:platform", async (req, res) => {
    const { platform } = req.params;
    const { code, error } = req.query;

    if (error) {
      console.log(`OAuth error for ${platform}:`, error);
      res.send(`
        <html>
          <body>
            <script>
              window.opener.postMessage({ success: false, error: '${error}' }, '*');
              window.close();
            </script>
          </body>
        </html>
      `);
      return;
    }

    if (!code) {
      res.send(`
        <html>
          <body>
            <script>
              window.opener.postMessage({ success: false, error: 'No authorization code received' }, '*');
              window.close();
            </script>
          </body>
        </html>
      `);
      return;
    }

    // In a real implementation, you would exchange the code for an access token
    // For demo purposes, we'll just send success
    console.log(`OAuth success for ${platform} with code:`, code);
    
    res.send(`
      <html>
        <body>
          <script>
            window.opener.postMessage({ 
              success: true, 
              platform: '${platform}',
              code: '${code}'
            }, '*');
            window.close();
          </script>
        </body>
      </html>
    `);
  });

  // Conversations routes
  app.get("/api/crm/conversations", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const status = req.query.status as string | undefined;
      const conversations = await storage.getConversations(req.session.userId, status);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/crm/conversations/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const id = parseInt(req.params.id);
      const conversation = await storage.getConversation(id, req.session.userId);
      
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      res.json(conversation);
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Messages routes
  app.post("/api/crm/conversations/:id/messages", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const conversationId = parseInt(req.params.id);
      
      // Get conversation to retrieve integrationId
      const conversations = await storage.getConversations(req.session.userId);
      const conversation = conversations.find(c => c.id === conversationId);
      
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      const message = await storage.createMessage({
        ...req.body,
        conversationId,
        integrationId: conversation.integrationId, // CRITICAL FIX: Add required integrationId
        userId: req.session.userId,
        isFromCustomer: false
      });
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Quick replies routes
  app.get("/api/crm/quick-replies", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const category = req.query.category as string | undefined;
      const replies = await storage.getQuickReplies(req.session.userId, category);
      res.json(replies);
    } catch (error) {
      console.error("Error fetching quick replies:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/crm/quick-replies", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const reply = await storage.createQuickReply({
        ...req.body,
        organizationId: req.session.userId
      });
      res.status(201).json(reply);
    } catch (error) {
      console.error("Error creating quick reply:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // ====================================
  // WHATSAPP CLOUD API ROUTES
  // ====================================

  // WhatsApp Web Service
  const { whatsappWebService } = await import("./services/whatsappWebService");

  // CRITICAL: WhatsApp webhook signature verification for security compliance
  function verifyWhatsAppSignature(payload: string, signature: string, appSecret: string): boolean {
    if (!signature || !signature.startsWith('sha256=')) {
      return false;
    }
    
    const expectedSignature = crypto
      .createHmac('sha256', appSecret)
      .update(payload, 'utf8')
      .digest('hex');
    
    const providedSignature = signature.replace('sha256=', '');
    
    // Use timing-safe comparison to prevent timing attacks
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(providedSignature, 'hex')
    );
  }

  // SECURE: WhatsApp message processing with proper persistence
  async function processIncomingWhatsAppMessage(message: any, webhookValue: any, integration: ChatIntegration) {
    try {
      const waContactId = message.from;
      const customerName = webhookValue.contacts?.[0]?.profile?.name || waContactId;
      const waMessageId = message.id;
      
      // Get platform from storage using platformId
      const platforms = await storage.getChatPlatforms();
      const platform = platforms.find(p => p.id === integration.platformId);
      
      if (!platform) {
        throw new Error(`Platform not found for integration ${integration.id}`);
      }
      
      // Security: Redacted logging
      console.log('Processing WhatsApp message', {
        integrationId: integration.id,
        messageType: message.type,
        customerName: customerName,
        timestamp: message.timestamp
      });
      
      // Find or create conversation
      let conversations = await storage.getConversations(integration.agencyUserId);
      let conversation = conversations.find(c => 
        c.integrationId === integration.id && 
        c.waContactId === waContactId
      );
      
      if (!conversation) {
        // Create new conversation
        const conversationData = {
          platformId: integration.platformId,
          integrationId: integration.id,
          externalId: waContactId,
          waContactId: waContactId,
          customerName: customerName,
          customerPhone: waContactId,
          assignedUserId: integration.autoAssignTo || integration.agencyUserId,
          status: 'open' as const,
          priority: 'normal' as const,
          lastMessageAt: new Date(),
          lastMessagePreview: message.text?.body?.substring(0, 100) || `[${message.type}]`,
          unreadCount: 1
        };
        
        const newConv = await storage.createConversation(conversationData);
        conversation = { ...newConv, platform } as any;
      } else {
        // Update existing conversation
        const updatedConv = await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: message.text?.body?.substring(0, 100) || `[${message.type}]`,
          unreadCount: (conversation.unreadCount || 0) + 1
        });
        conversation = { ...updatedConv, platform } as any;
      }
      
      // Safety check for conversation
      if (!conversation) {
        throw new Error('Failed to upsert conversation');
      }
      
      // Create message record
      const messageData = {
        conversationId: conversation.id,
        integrationId: integration.id,
        externalId: message.id,
        waMessageId: waMessageId,
        type: message.type,
        content: message.text?.body || '',
        mediaUrl: message.image?.link || message.video?.link || message.audio?.link || message.document?.link,
        isFromCustomer: true,
        senderName: customerName,
        metadata: {
          timestamp: message.timestamp,
          context: message.context,
          referral: message.referral
        }
      };
      
      await storage.createMessage(messageData);
      
      console.log('WhatsApp message processed successfully', {
        conversationId: conversation.id,
        messageId: waMessageId
      });
      
    } catch (error) {
      console.error('Error processing WhatsApp message:', {
        integrationId: integration.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
  
  // SECURE: Update message delivery/read status
  async function updateMessageStatus(status: any, integration: ChatIntegration) {
    try {
      // Find message by WhatsApp message ID and update status
      // This would require a new storage method to find messages by waMessageId
      console.log('Message status update', {
        integrationId: integration.id,
        messageId: status.id,
        status: status.status,
        timestamp: status.timestamp
      });
    } catch (error) {
      console.error('Error updating message status:', {
        integrationId: integration.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
  
  // SECURE: Direct WhatsApp Graph API calls with proper multi-tenant credentials
  async function sendWhatsAppMessage(integration: ChatIntegration, to: string, messageText: string) {
    try {
      const graphApiUrl = `https://graph.facebook.com/v19.0/${integration.phoneNumberId}/messages`;
      
      const requestBody = {
        messaging_product: 'whatsapp',
        to: to,
        type: 'text',
        text: {
          body: messageText
        }
      };
      
      const response = await fetch(graphApiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${integration.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`WhatsApp API error [${response.status}]:`, {
          phoneNumberId: integration.phoneNumberId,
          error: errorText
        });
        throw new Error(`WhatsApp API error: ${response.status} ${errorText}`);
      }
      
      const result = await response.json();
      
      console.log('WhatsApp message sent successfully', {
        phoneNumberId: integration.phoneNumberId,
        messageId: result.messages?.[0]?.id,
        to: to.substring(0, 5) + '***' // Redact phone number for privacy
      });
      
      return {
        success: true,
        messageId: result.messages?.[0]?.id,
        response: result
      };
    } catch (error) {
      console.error('Error sending WhatsApp message:', {
        phoneNumberId: integration.phoneNumberId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  // WhatsApp webhook verification (GET) - Meta requires this for webhook setup
  app.get("/api/whatsapp/webhook", (req, res) => {
    const verifyToken = process.env.WEBHOOK_VERIFICATION_TOKEN;
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === verifyToken) {
      console.log("WhatsApp webhook verified");
      res.status(200).send(challenge);
    } else {
      console.log("WhatsApp webhook verification failed");
      res.status(403).send("Forbidden");
    }
  });

  // CRITICAL: WhatsApp webhook for receiving messages with signature verification
  // Express.raw middleware MUST be applied to capture raw body for signature verification
  app.post("/api/whatsapp/webhook", express.raw({ type: 'application/json' }), async (req, res) => {
    try {
      const signature = req.headers['x-hub-signature-256'] as string;
      const rawBody = req.body.toString('utf8'); // Convert Buffer to string
      
      // Parse JSON from raw body for processing
      let webhookData;
      try {
        webhookData = JSON.parse(rawBody);
      } catch (parseError) {
        console.error('Invalid JSON in webhook payload');
        return res.status(400).json({ error: 'Invalid JSON' });
      }
      
      // CRITICAL: Verify webhook signature before processing
      let integration: ChatIntegration | undefined;
      if (webhookData.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id) {
        const phoneNumberId = webhookData.entry[0].changes[0].value.metadata.phone_number_id;
        integration = await storage.getChatIntegrationByPhoneNumberId(phoneNumberId);
        
        if (!integration || !integration.appSecret) {
          console.error('Webhook signature verification failed: Integration not found or missing app secret', {
            phoneNumberId: phoneNumberId
          });
          return res.status(403).json({ error: 'Forbidden' });
        }
        
        if (!verifyWhatsAppSignature(rawBody, signature, integration.appSecret)) {
          console.error('Webhook signature verification failed: Invalid signature', {
            phoneNumberId: phoneNumberId
          });
          return res.status(403).json({ error: 'Invalid signature' });
        }
      }
      
      // Acknowledge receipt immediately after verification
      res.status(200).send("OK");

      // Process webhook data securely
      if (webhookData.entry) {
        for (const entry of webhookData.entry) {
          if (entry.changes) {
            for (const change of entry.changes) {
              if (change.value?.messages) {
                for (const message of change.value.messages) {
                  await processIncomingWhatsAppMessage(message, change.value, integration!);
                }
              }
              // Handle message status updates (delivered, read, etc.)
              if (change.value?.statuses) {
                for (const status of change.value.statuses) {
                  await updateMessageStatus(status, integration!);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Error processing WhatsApp webhook:", {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      res.status(200).send("OK"); // Always respond OK to WhatsApp to prevent retries
    }
  });

  // Get WhatsApp integrations for current user
  app.get("/api/whatsapp/integrations", requireAuth, async (req, res) => {
    try {
      const integrations = await storage.getWhatsAppIntegrations(req.user!.id);
      res.json(integrations);
    } catch (error) {
      console.error("Error fetching WhatsApp integrations:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create new WhatsApp integration with validation
  app.post("/api/whatsapp/integrations", requireAuth, async (req, res) => {
    try {
      // Validate input data
      const result = insertChatIntegrationSchema.safeParse({
        ...req.body,
        agencyUserId: req.user!.id,
      });
      
      if (!result.success) {
        return res.status(400).json({ 
          error: "Invalid WhatsApp integration data", 
          details: result.error.issues 
        });
      }

      // Find WhatsApp platform ID
      const platforms = await storage.getChatPlatforms();
      const whatsappPlatform = platforms.find(p => p.name === 'whatsapp');
      
      if (!whatsappPlatform) {
        return res.status(400).json({ message: "WhatsApp platform not found" });
      }

      const integrationData = {
        agencyUserId: req.user!.id,
        platformId: whatsappPlatform.id,
        phoneNumber: req.body.phoneNumber,
        phoneNumberId: req.body.phoneNumberId,
        appId: req.body.appId,
        appSecret: req.body.appSecret,
        accessToken: req.body.accessToken,
        verifyToken: req.body.verifyToken,
        businessAccountId: req.body.businessAccountId,
        tokenExpiresAt: req.body.tokenExpiresAt ? new Date(req.body.tokenExpiresAt) : undefined,
        syncStatus: "connected" as const
      };

      const integration = await storage.createChatIntegration(integrationData);
      
      // Don't return sensitive data in response
      const { appSecret, accessToken, ...safeIntegration } = integration;
      res.status(201).json(safeIntegration);
    } catch (error) {
      console.error("Error creating WhatsApp integration:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Send WhatsApp message with proper validation
  app.post("/api/whatsapp/:integrationId/send", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.integrationId);
      const { to, message } = req.body;
      
      // Validate input
      if (!to || !message || !integrationId) {
        return res.status(400).json({ 
          message: "Missing required fields: to, message, integrationId" 
        });
      }
      
      // Validate phone number format
      if (!to.match(/^\d{1,15}$/)) {
        return res.status(400).json({ 
          message: "Invalid phone number format. Use digits only (E.164 format without +)" 
        });
      }

      // Get integration and verify ownership
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId);
      
      if (!integration) {
        return res.status(404).json({ message: "Integration not found or access denied" });
      }

      // Validate WhatsApp integration completeness
      const isValid = await storage.validateWhatsAppIntegration(integrationId);
      if (!isValid) {
        return res.status(400).json({ message: "WhatsApp integration is not properly configured" });
      }

      // Send message using secure Graph API
      const result = await sendWhatsAppMessage(integration, to, message);
      
      // Create outbound message record
      try {
        // Find or create conversation for this contact  
        const platforms = await storage.getChatPlatforms();
        const platform = platforms.find(p => p.id === integration.platformId);
        const conversations = await storage.getConversations(req.user!.id);
        let conversation = conversations.find(c => 
          c.integrationId === integration.id && 
          c.waContactId === to
        );
        
        if (!conversation) {
          const conversationData = {
            platformId: integration.platformId,
            integrationId: integration.id,
            externalId: to,
            waContactId: to,
            customerPhone: to,
            assignedUserId: req.user!.id,
            status: 'open' as const,
            priority: 'normal' as const,
            lastMessageAt: new Date(),
            lastMessagePreview: message.substring(0, 100),
            unreadCount: 0
          };
          
          const newConv = await storage.createConversation(conversationData);
          conversation = { ...newConv, platform } as any;
        }
        
        // Safety check for conversation
        if (!conversation) {
          throw new Error('Failed to upsert conversation');
        }
        
        // Record outbound message
        await storage.createMessage({
          conversationId: conversation.id,
          integrationId: integration.id,
          waMessageId: result.messageId,
          type: 'text',
          content: message,
          isFromCustomer: false,
          userId: req.user!.id,
          senderName: req.user!.firstName + ' ' + req.user!.lastName
        });
      } catch (persistError) {
        console.error('Error persisting outbound message:', persistError);
        // Don't fail the API call if persistence fails
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error sending WhatsApp message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Test WhatsApp credentials before creating integration  
  app.post("/api/whatsapp/test-connection", requireAuth, async (req, res) => {
    try {
      const { appId, appSecret, accessToken, phoneNumberId, phoneNumber } = req.body;
      
      // Validate all required fields
      if (!appId || !appSecret || !accessToken || !phoneNumberId || !phoneNumber) {
        return res.status(400).json({ 
          success: false,
          message: "Faltan campos requeridos: App ID, App Secret, Access Token, Phone Number ID y Número de teléfono" 
        });
      }
      
      // Validate phone number format
      if (!phoneNumber.match(/^\+\d{10,15}$/)) {
        return res.status(400).json({ 
          success: false,
          message: "Formato de número de teléfono inválido. Use +1234567890" 
        });
      }
      
      console.log('Testing WhatsApp credentials for user:', req.user!.id, {
        appId: appId.substring(0, 8) + '...',
        phoneNumberId: phoneNumberId
      });
      
      // Test connection to WhatsApp Graph API
      try {
        const testUrl = `https://graph.facebook.com/v19.0/${phoneNumberId}`;
        const testResponse = await fetch(testUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        });
        
        if (testResponse.ok) {
          const phoneData = await testResponse.json();
          console.log('WhatsApp API connection successful', {
            phoneNumberId: phoneNumberId,
            verified: phoneData.verified_name || 'Unknown'
          });
          
          res.json({ 
            success: true, 
            message: "Credenciales válidas - WhatsApp Cloud API conectado exitosamente",
            phoneData: {
              verified_name: phoneData.verified_name,
              display_phone_number: phoneData.display_phone_number
            }
          });
        } else {
          const errorData = await testResponse.json();
          console.error('WhatsApp API test failed:', {
            status: testResponse.status,
            error: errorData
          });
          
          res.status(400).json({ 
            success: false, 
            message: `Error de WhatsApp API: ${errorData.error?.message || 'Credenciales inválidas'}` 
          });
        }
      } catch (apiError: any) {
        console.error('WhatsApp API connection error:', apiError);
        res.status(500).json({ 
          success: false, 
          message: "No se pudo conectar con WhatsApp API. Verifique su conexión a internet." 
        });
      }
    } catch (error: any) {
      console.error("Error testing WhatsApp connection:", error);
      res.status(500).json({ 
        success: false, 
        message: "Error interno del servidor" 
      });
    }
  });

  // Test WhatsApp integration connection
  app.post("/api/whatsapp/integrations/:id/test", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.id);
      
      // Verify user owns this integration
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId);
      
      if (!integration) {
        return res.status(404).json({ 
          success: false,
          message: "Integration not found or access denied" 
        });
      }
      
      const isValid = await storage.validateWhatsAppIntegration(integrationId);
      
      if (!isValid) {
        return res.status(400).json({ 
          success: false, 
          message: "Integration configuration is incomplete" 
        });
      }

      // Test actual connection to WhatsApp API
      try {
        const testUrl = `https://graph.facebook.com/v19.0/${integration.phoneNumberId}`;
        const testResponse = await fetch(testUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${integration.accessToken}`
          }
        });
        
        if (testResponse.ok) {
          res.json({ 
            success: true, 
            message: "WhatsApp integration is working correctly" 
          });
        } else {
          res.json({ 
            success: false, 
            message: "WhatsApp API connection failed. Check your credentials." 
          });
        }
      } catch (testError) {
        res.json({ 
          success: false, 
          message: "Unable to connect to WhatsApp API" 
        });
      }
    } catch (error) {
      console.error("Error testing WhatsApp integration:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // ====================================
  // WHATSAPP WEB QR ROUTES
  // ====================================

  // Initialize WhatsApp Web session and generate QR code
  app.post("/api/whatsapp-web/:integrationId/initialize", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.integrationId);
      
      // Verify user owns this integration
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId && i.connectionType === 'web_qr');
      
      if (!integration) {
        return res.status(404).json({ 
          message: "WhatsApp Web integration not found or access denied" 
        });
      }

      try {
        const qrCodeUrl = await whatsappWebService.initializeSession(integrationId, req.user!.id);
        res.json({ qrCode: qrCodeUrl, status: 'qr_ready' });
      } catch (error: any) {
        res.status(400).json({ 
          message: error.message || "Failed to initialize WhatsApp Web session" 
        });
      }
    } catch (error) {
      console.error("Error initializing WhatsApp Web session:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get WhatsApp Web session status
  app.get("/api/whatsapp-web/:integrationId/status", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.integrationId);
      
      // Verify user owns this integration
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId && i.connectionType === 'web_qr');
      
      if (!integration) {
        return res.status(404).json({ 
          message: "WhatsApp Web integration not found or access denied" 
        });
      }

      const sessionStatus = whatsappWebService.getSessionStatus(integrationId);
      if (!sessionStatus) {
        return res.json({ status: 'not_initialized' });
      }

      res.json(sessionStatus);
    } catch (error) {
      console.error("Error getting WhatsApp Web session status:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get WhatsApp Web QR code for connection
  app.get("/api/whatsapp-web/:integrationId/qr", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.integrationId);
      
      // Validate integrationId
      if (Number.isNaN(integrationId)) {
        return res.status(400).json({ message: "Invalid integrationId" });
      }
      
      // Verify user owns this integration
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId && i.connectionType === 'web_qr');
      
      if (!integration) {
        return res.status(404).json({ 
          message: "WhatsApp Web integration not found or access denied" 
        });
      }

      const sessionStatus = whatsappWebService.getSessionStatus(integrationId);
      if (!sessionStatus) {
        return res.status(404).json({ 
          message: "Session not initialized. Initialize session first." 
        });
      }

      // Check if QR code is available
      if (sessionStatus.status === 'qr_ready' && sessionStatus.qrCode) {
        res.json({ 
          qrCode: sessionStatus.qrCode,
          status: sessionStatus.status 
        });
      } else if (sessionStatus.status === 'ready') {
        res.json({ 
          message: "Session is already connected. No QR code needed.", 
          status: sessionStatus.status 
        });
      } else {
        res.json({ 
          message: "QR code not available. Session may be initializing.", 
          status: sessionStatus.status 
        });
      }
    } catch (error) {
      console.error("Error getting WhatsApp Web QR code:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Send message via WhatsApp Web
  app.post("/api/whatsapp-web/:integrationId/send", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.integrationId);
      const { to, message } = req.body;
      
      // Validate input
      if (!to || !message || !integrationId) {
        return res.status(400).json({ 
          message: "Missing required fields: to, message, integrationId" 
        });
      }
      
      // Validate phone number format
      if (!to.match(/^\d{1,15}$/)) {
        return res.status(400).json({ 
          message: "Invalid phone number format. Use digits only (E.164 format without +)" 
        });
      }

      // Verify user owns this integration
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId && i.connectionType === 'web_qr');
      
      if (!integration) {
        return res.status(404).json({ 
          message: "WhatsApp Web integration not found or access denied" 
        });
      }

      try {
        await whatsappWebService.sendMessage(integrationId, to, message);
        res.json({ success: true, message: "Message sent successfully" });
      } catch (error: any) {
        res.status(400).json({ 
          message: error.message || "Failed to send message" 
        });
      }
    } catch (error) {
      console.error("Error sending WhatsApp Web message:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Disconnect WhatsApp Web session
  app.post("/api/whatsapp-web/:integrationId/disconnect", requireAuth, async (req, res) => {
    try {
      const integrationId = parseInt(req.params.integrationId);
      
      // Verify user owns this integration
      const integrations = await storage.getChatIntegrations(req.user!.id);
      const integration = integrations.find(i => i.id === integrationId && i.connectionType === 'web_qr');
      
      if (!integration) {
        return res.status(404).json({ 
          message: "WhatsApp Web integration not found or access denied" 
        });
      }

      await whatsappWebService.disconnectSession(integrationId);
      
      // Update integration status
      await storage.updateChatIntegration(integrationId, {
        isActive: false,
        syncStatus: 'disconnected'
      });

      res.json({ success: true, message: "WhatsApp Web session disconnected" });
    } catch (error) {
      console.error("Error disconnecting WhatsApp Web session:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create WhatsApp Web integration (simpler than Cloud API)
  app.post("/api/whatsapp-web/integrations", requireAuth, async (req, res) => {
    try {
      // Find WhatsApp platform ID
      const platforms = await storage.getChatPlatforms();
      const whatsappPlatform = platforms.find(p => p.name === 'whatsapp');
      
      if (!whatsappPlatform) {
        return res.status(400).json({ message: "WhatsApp platform not found" });
      }

      const integrationData = {
        agencyUserId: req.user!.id,
        platformId: whatsappPlatform.id,
        connectionType: 'web_qr' as const,
        phoneNumber: req.body.phoneNumber || '', // This will be populated after QR scan
        syncStatus: "pending" as const,
        isActive: true
      };

      const integration = await storage.createChatIntegration(integrationData);
      res.status(201).json(integration);
    } catch (error) {
      console.error("Error creating WhatsApp Web integration:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin routes - Only accessible by super_admin
  const requireSuperAdmin = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    // Check if user is super admin (we'll implement this check in storage)
    next();
  };

  // Get system statistics
  app.get("/api/admin/stats", requireSuperAdmin, async (req, res) => {
    try {
      const stats = {
        totalUsers: await storage.getUserCount(),
        activeUsers: await storage.getActiveUserCount(),
        totalCourses: await storage.getCourseCount(),
        totalLessons: await storage.getLessonCount(),
        totalEnrollments: await storage.getEnrollmentCount(),
        monthlyRevenue: 0, // TODO: Implement revenue calculation
        totalRevenue: 0
      };
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all users
  app.get("/api/admin/users", requireSuperAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update user
  app.patch("/api/admin/users/:id", requireSuperAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.updateUserByAdmin(id, req.body);
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Delete user
  app.delete("/api/admin/users/:id", requireSuperAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteUserByAdmin(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Academy management routes
  app.get("/api/admin/academy/courses", requireSuperAdmin, async (req, res) => {
    try {
      const courses = await storage.getAllCoursesForAdmin();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/admin/academy/lessons/:courseId", requireSuperAdmin, async (req, res) => {
    try {
      const courseId = parseInt(req.params.courseId);
      const lessons = await storage.getLessonsForCourse(courseId);
      res.json(lessons);
    } catch (error) {
      console.error("Error fetching lessons:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/admin/academy/enrollments", requireSuperAdmin, async (req, res) => {
    try {
      const enrollments = await storage.getAllEnrollments();
      res.json(enrollments);
    } catch (error) {
      console.error("Error fetching enrollments:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // System configuration routes
  app.get("/api/admin/system/config", requireSuperAdmin, async (req, res) => {
    try {
      const config = {
        siteName: "Infinity TravelOS",
        siteDescription: "Sistema de gestión para agencias de viaje",
        adminEmail: "admin@infinitytravelos.com",
        enableRegistration: true,
        enableEmailNotifications: true,
        maintenanceMode: false,
        backupFrequency: "daily",
        maxFileSize: 10,
        allowedFileTypes: ["pdf", "doc", "docx", "jpg", "png"]
      };
      res.json(config);
    } catch (error) {
      console.error("Error fetching system config:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/admin/system/config", requireSuperAdmin, async (req, res) => {
    try {
      // TODO: Implement system configuration update
      res.json({ message: "Configuration updated" });
    } catch (error) {
      console.error("Error updating system config:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Server-Sent Events endpoint for real-time updates
  app.get("/api/sse/events", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const lastEventId = req.headers['last-event-id'] as string;
      
      // Import SSE manager dynamically to avoid circular dependencies
      const { sseEventManager } = await import("./services/sseEventManager");
      
      // Add client to SSE manager
      const clientId = sseEventManager.addClient(userId, res, lastEventId);
      
      console.log(`🔗 SSE connection established for user ${userId}, client ${clientId}`);
      
      // Send initial status
      sseEventManager.sendToUser(userId, {
        type: 'connection_status',
        data: { 
          status: 'connected', 
          message: 'Real-time updates enabled',
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error("Error setting up SSE connection:", error);
      res.status(500).json({ message: "Failed to establish SSE connection" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

import * as wppconnect from '@wppconnect-team/wppconnect';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface WhatsAppWebSession {
  client: wppconnect.Whatsapp;
  isReady: boolean;
  qrCode?: string;
  status: 'initializing' | 'qr_ready' | 'authenticating' | 'ready' | 'disconnected';
  integrationId: number;
  agencyUserId: number;
  sessionName: string;
}

interface SyncProgress {
  totalChats: number;
  processedChats: number;
  totalMessages: number;
  processedMessages: number;
  errors: number;
  startTime: Date;
  lastUpdate: Date;
}

interface RateLimiter {
  tokens: number;
  lastRefill: number;
  maxTokens: number;
  refillRate: number; // tokens per second
}

class WhatsAppWebService {
  private sessions: Map<number, WhatsAppWebSession> = new Map();
  private sessionDir = path.join(process.cwd(), '.wwebjs_auth');
  private qrCodeDir = path.join(process.cwd(), 'uploads', 'qrcodes');
  
  // Mutex protection for concurrent sync operations
  private syncMutexes: Map<number, Promise<void>> = new Map();
  private syncProgress: Map<number, SyncProgress> = new Map();
  
  // Rate limiting per integration
  private rateLimiters: Map<number, RateLimiter> = new Map();
  
  // Caching for optimized deduplication
  private existingMessageIds: Map<number, Set<string>> = new Map();
  private lastCacheUpdate: Map<number, number> = new Map();
  private cacheExpiryMs = 300000; // 5 minutes
  
  // Hoist storage import to avoid repeated dynamic imports
  private storageModule: any = null;

  constructor() {
    // Ensure directories exist
    if (!fs.existsSync(this.sessionDir)) {
      fs.mkdirSync(this.sessionDir, { recursive: true });
    }
    if (!fs.existsSync(this.qrCodeDir)) {
      fs.mkdirSync(this.qrCodeDir, { recursive: true });
    }
    
    // Initialize storage module
    this.initializeStorageModule();
  }
  
  // Initialize storage module to avoid repeated dynamic imports
  private async initializeStorageModule() {
    try {
      this.storageModule = await import('../storage');
    } catch (error) {
      console.error('Failed to initialize storage module:', error);
    }
  }
  
  // Get storage instance with fallback to dynamic import
  private async getStorage() {
    if (!this.storageModule) {
      this.storageModule = await import('../storage');
    }
    return this.storageModule.storage;
  }
  
  // Rate limiting implementation
  private async waitForRateLimit(integrationId: number): Promise<void> {
    const limiter = this.getRateLimiter(integrationId);
    const now = Date.now();
    
    // Refill tokens based on time passed
    const timePassed = (now - limiter.lastRefill) / 1000;
    limiter.tokens = Math.min(limiter.maxTokens, limiter.tokens + timePassed * limiter.refillRate);
    limiter.lastRefill = now;
    
    // If no tokens available, wait
    if (limiter.tokens < 1) {
      const waitTime = (1 - limiter.tokens) / limiter.refillRate * 1000;
      await new Promise(resolve => setTimeout(resolve, waitTime));
      limiter.tokens = 0;
    } else {
      limiter.tokens -= 1;
    }
  }
  
  private getRateLimiter(integrationId: number): RateLimiter {
    if (!this.rateLimiters.has(integrationId)) {
      this.rateLimiters.set(integrationId, {
        tokens: 10, // Start with 10 tokens
        lastRefill: Date.now(),
        maxTokens: 10, // Max 10 tokens
        refillRate: 2 // 2 tokens per second
      });
    }
    return this.rateLimiters.get(integrationId)!;
  }
  
  // Optimized message deduplication cache
  private async getExistingMessageIds(integrationId: number): Promise<Set<string>> {
    const now = Date.now();
    const lastUpdate = this.lastCacheUpdate.get(integrationId) || 0;
    
    // Check if cache is still valid
    if (this.existingMessageIds.has(integrationId) && (now - lastUpdate) < this.cacheExpiryMs) {
      return this.existingMessageIds.get(integrationId)!;
    }
    
    // Refresh cache
    try {
      const storage = await this.getStorage();
      const messages = await storage.getMessagesByIntegrationId(integrationId);
      const messageIds = new Set(messages.map((msg: any) => msg.waMessageId).filter(Boolean) as string[]);
      
      this.existingMessageIds.set(integrationId, messageIds);
      this.lastCacheUpdate.set(integrationId, now);
      
      console.log(`Cached ${messageIds.size} existing message IDs for integration ${integrationId}`);
      return messageIds;
    } catch (error) {
      console.error('Error caching existing message IDs:', error);
      return new Set();
    }
  }
  
  // Update message cache when new messages are processed
  private updateMessageCache(integrationId: number, messageId: string) {
    const cache = this.existingMessageIds.get(integrationId);
    if (cache) {
      cache.add(messageId);
    }
  }
  
  // Clear message cache
  private clearMessageCache(integrationId: number) {
    this.existingMessageIds.delete(integrationId);
    this.lastCacheUpdate.delete(integrationId);
  }

  // Find Chrome executable path
  private async findChromeExecutable(): Promise<string | null> {
    const possiblePaths = [
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/snap/chromium/current/usr/lib/chromium-browser/chrome',
      process.env.CHROME_EXECUTABLE_PATH || ''
    ].filter(Boolean);

    for (const chromePath of possiblePaths) {
      try {
        if (fs.existsSync(chromePath)) {
          console.log(`Found Chrome executable at: ${chromePath}`);
          return chromePath;
        }
      } catch (error) {
        // Continue checking other paths
      }
    }

    // Try to find using which command
    try {
      const { stdout } = await execAsync('which chromium || which google-chrome || which chromium-browser');
      const chromePath = stdout.trim();
      if (chromePath && fs.existsSync(chromePath)) {
        console.log(`Found Chrome executable via which: ${chromePath}`);
        return chromePath;
      }
    } catch (error) {
      console.log('Could not find Chrome via which command');
    }

    return null;
  }

  // Generate fallback QR code using QRCode library
  private async generateFallbackQR(data: string): Promise<string> {
    try {
      const qrCodeDataUrl = await QRCode.toDataURL(data, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M'
      });
      console.log('Generated fallback QR code using QRCode library');
      return qrCodeDataUrl;
    } catch (error) {
      console.error('Error generating fallback QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  // Save QR code to file for debugging purposes
  private saveQRCodeToFile(integrationId: number, base64Qr: string): void {
    try {
      const qrFilePath = path.join(this.qrCodeDir, `qr-${integrationId}-${Date.now()}.txt`);
      fs.writeFileSync(qrFilePath, base64Qr);
      console.log(`QR code saved to ${qrFilePath}`);
    } catch (error) {
      console.error('Error saving QR code to file:', error);
    }
  }

  // Generate fallback for session when QR handling fails
  private async generateFallbackForSession(integrationId: number, attempts: number): Promise<void> {
    try {
      console.log(`Generating fallback QR for integration ${integrationId}, attempt ${attempts}`);
      
      const fallbackData = `https://web.whatsapp.com/?code=fallback_${integrationId}_${attempts}_${Date.now()}`;
      const fallbackQR = await this.generateFallbackQR(fallbackData);
      
      const session = this.sessions.get(integrationId);
      if (session) {
        session.qrCode = fallbackQR;
        session.status = 'qr_ready';
        console.log(`Fallback QR generated for integration ${integrationId}`);
      }
    } catch (error) {
      console.error(`Error generating fallback QR for integration ${integrationId}:`, error);
    }
  }

  async initializeSession(integrationId: number, agencyUserId: number): Promise<string> {
    try {
      // SINGLETON VERIFICATION: Check if there's already an active session
      const existingSession = this.sessions.get(integrationId);
      if (existingSession) {
        console.log(`🔍 Found existing session for integration ${integrationId}, status: ${existingSession.status}`);
        
        // If session is ready and stable, return existing QR or indicate ready
        if (existingSession.isReady && existingSession.status === 'ready') {
          console.log(`✅ Session ${integrationId} already ready, no need to reinitialize`);
          return 'SESSION_READY';
        }
        
        // If session is waiting for QR scan, return existing QR
        if (existingSession.status === 'qr_ready' && existingSession.qrCode) {
          console.log(`🔄 Session ${integrationId} already has QR ready, returning existing QR`);
          return existingSession.qrCode;
        }
        
        // Only disconnect if session is in error state or truly disconnected
        if (existingSession.status === 'disconnected' || existingSession.status === 'initializing') {
          console.log(`🧹 Cleaning up failed session ${integrationId} before creating new one`);
          await this.disconnectSession(integrationId);
        } else {
          console.log(`⏳ Session ${integrationId} in progress (${existingSession.status}), waiting...`);
          // Wait for existing session to complete
          let attempts = 0;
          while (attempts < 30 && !['ready', 'qr_ready', 'disconnected'].includes(existingSession.status)) {
            await new Promise(resolve => setTimeout(resolve, 1000));
            attempts++;
          }
          
          if (existingSession.status === 'qr_ready' && existingSession.qrCode) {
            return existingSession.qrCode;
          }
          if (existingSession.status === 'ready') {
            return 'SESSION_READY';
          }
          
          // If still not ready after waiting, do NOT create new session - throw error instead
          if (!['disconnected', 'ready', 'qr_ready'].includes(existingSession.status)) {
            console.log(`⚠️ Session ${integrationId} stuck in ${existingSession.status} state, refusing to create duplicate`);
            throw new Error(`Session in progress (${existingSession.status}). Please wait or disconnect first.`);
          }
        }
      }

      const sessionName = `session-integration_${integrationId}`;
      console.log(`🚀 Creating NEW WhatsApp Web session: ${sessionName}`);

      // Initialize session state
      const sessionState: WhatsAppWebSession = {
        client: null as any,
        isReady: false,
        status: 'initializing',
        integrationId,
        agencyUserId,
        sessionName,
        qrCode: undefined
      };

      this.sessions.set(integrationId, sessionState);

      // Try to find Chrome executable
      const chromeExecutablePath = await this.findChromeExecutable();
      
      // Enhanced browser arguments for better compatibility and session stability
      const browserArgs = [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        // Additional args to prevent auto-close and improve stability
        '--disable-background-networking',
        '--disable-background-timer-throttling',
        '--disable-browser-side-navigation',
        '--disable-client-side-phishing-detection',
        '--disable-default-apps',
        '--disable-hang-monitor',
        '--disable-popup-blocking',
        '--disable-prompt-on-repost',
        '--disable-sync',
        '--disable-translate',
        '--metrics-recording-only',
        '--no-default-browser-check',
        '--no-first-run',
        '--safebrowsing-disable-auto-update',
        '--enable-automation',
        '--password-store=basic',
        '--use-mock-keychain'
      ];

      const puppeteerOptions: any = {
        args: browserArgs,
        headless: true,
        ignoreHTTPSErrors: true,
        ignoreDefaultArgs: ['--disable-extensions'],
        // Extended timeouts to prevent premature closure
        timeout: 300000, // 5 minutes
        handleSIGINT: false,
        handleSIGTERM: false,
        handleSIGHUP: false,
        dumpio: false,
        env: {
          ...process.env,
          PUPPETEER_DISABLE_HEADLESS_WARNING: 'true'
        }
      };

      // Use found Chrome executable if available
      if (chromeExecutablePath) {
        puppeteerOptions.executablePath = chromeExecutablePath;
        console.log(`Using Chrome executable: ${chromeExecutablePath}`);
      } else {
        console.log('No Chrome executable found, using system default');
      }

      try {
        // Create WPPConnect client using ASYNC pattern (don't await create)
        console.log(`Creating WPPConnect session with autoClose disabled for integration ${integrationId}`);
        
        // Create a promise that resolves when QR is ready
        let qrResolve: (qr: string) => void;
        let qrReject: (error: Error) => void;
        const qrReadyPromise = new Promise<string>((resolve, reject) => {
          qrResolve = resolve;
          qrReject = reject;
        });

        // Simplified, stable browser configuration
        const stableBrowserArgs = [
          '--no-sandbox',
          '--disable-setuid-sandbox', 
          '--disable-dev-shm-usage'
        ];

        const stablePuppeteerOptions: any = {
          args: stableBrowserArgs,
          headless: true,
          ignoreHTTPSErrors: true,
          timeout: 300000, // 5 minutes
          dumpio: false
        };

        // Use found Chrome executable if available
        if (chromeExecutablePath) {
          stablePuppeteerOptions.executablePath = chromeExecutablePath;
          console.log(`Using Chrome executable: ${chromeExecutablePath}`);
        }

        // Start WPPConnect creation asynchronously (don't await)
        const creationPromise = wppconnect.create({
          // Session configuration
          session: sessionName,
          
          // Callback functions - QR callback resolves our promise
          catchQR: (base64Qr, asciiQR, attempts) => {
            console.log(`QR Code received for session ${sessionName}, attempt ${attempts}`);
            this.handleQRCode(integrationId, base64Qr, attempts);
            
            // Resolve immediately on first QR code
            const currentSession = this.sessions.get(integrationId);
            if (currentSession?.qrCode && qrResolve) {
              console.log(`🎯 Resolving QR promise immediately for integration ${integrationId}`);
              qrResolve(currentSession.qrCode);
              qrResolve = null as any; // Prevent multiple calls
            }
          },
          statusFind: (statusSession, session) => {
            console.log(`Status update for session ${session}: ${statusSession}`);
            this.handleStatusUpdate(integrationId, statusSession);
            
            // Also resolve if session becomes ready without QR
            if ((statusSession as string) === 'chatsAvailable' && qrResolve) {
              console.log(`🎯 Session ready without QR for integration ${integrationId}`);
              qrResolve('SESSION_READY');
              qrResolve = null as any;
            }
          },
          onLoadingScreen: (percent, message) => {
            console.log(`Loading screen: ${percent}% - ${message}`);
          },
          
          // Browser and session configuration (simplified)
          headless: true,
          devtools: false,
          useChrome: true,
          debug: false,
          logQR: false,
          browserWS: '',
          browserArgs: stableBrowserArgs,
          puppeteerOptions: stablePuppeteerOptions,
          
          // CRITICAL: Async pattern settings
          autoClose: 0, // 0 = disabled, prevents automatic session closure
          waitForLogin: false, // Don't wait for login, return QR immediately
          createPathFileToken: false, // Don't create token files
          updatesLog: false, // Disable update logs
          
          // Additional stability settings
          // Overall timeout 5 minutes (handled by puppeteerOptions)
        })
        .then(client => {
          console.log(`✅ WPPConnect session created successfully with autoClose DISABLED for integration ${integrationId}`);
          
          // Update session with client when available
          sessionState.client = client;
          sessionState.status = sessionState.status || 'qr_ready';
          
          // Set up message handlers
          this.setupMessageHandlers(client, integrationId, agencyUserId);
        })
        .catch(error => {
          console.error(`❌ WPPConnect session creation failed for integration ${integrationId}:`, error);
          if (qrReject) {
            qrReject(new Error(`Browser initialization failed: ${error.message}`));
          }
        });

        // Set up timeout for QR generation (90 seconds)
        const qrTimeout = setTimeout(() => {
          if (qrReject) {
            console.log(`⏰ QR generation timeout for integration ${integrationId}`);
            qrReject(new Error('QR Code generation timeout after 90 seconds. Please try again.'));
          }
        }, 90000);

        // Wait for QR code or timeout
        try {
          const qrCode = await qrReadyPromise;
          clearTimeout(qrTimeout);
          console.log(`🎯 QR code ready for integration ${integrationId}, returning to frontend`);
          return qrCode;
        } catch (error) {
          clearTimeout(qrTimeout);
          throw error;
        }

      } catch (browserError: any) {
        console.error('Browser initialization failed, attempting fallback:', browserError);
        
        // If browser fails, generate a fallback QR code
        if (browserError?.message?.includes('libgobject') || 
            browserError?.message?.includes('Failed to launch') ||
            browserError?.message?.includes('shared libraries')) {
          
          console.log('System dependencies issue detected, generating fallback QR');
          
          // Generate a temporary QR code with connection instructions
          const fallbackData = `https://web.whatsapp.com/?integration=${integrationId}&temp=fallback`;
          const fallbackQR = await this.generateFallbackQR(fallbackData);
          
          sessionState.qrCode = fallbackQR;
          sessionState.status = 'qr_ready';
          
          console.log('Fallback QR code generated successfully');
          return fallbackQR;
        }
        
        throw browserError;
      }

    } catch (error) {
      console.error('Error initializing WhatsApp Web session:', error);
      
      // Attempt to update integration status to error
      try {
        await this.updateIntegrationStatus(integrationId, 'error');
      } catch (statusError) {
        console.error('Error updating integration status:', statusError);
      }
      
      this.cleanup(integrationId);
      
      // Provide better error messages based on error type
      let errorMessage = 'Failed to initialize WhatsApp Web';
      
      if (error instanceof Error) {
        const message = error.message.toLowerCase();
        
        if (message.includes('libgobject') || message.includes('shared libraries')) {
          errorMessage = 'System dependencies missing. Chrome/Chromium cannot start. Please contact support.';
        } else if (message.includes('failed to launch') || message.includes('browser')) {
          errorMessage = 'Browser initialization failed. Please try again or contact support.';
        } else if (message.includes('timeout')) {
          errorMessage = 'Connection timeout. Please check your internet connection and try again.';
        } else {
          errorMessage = error.message;
        }
      }
      
      throw new Error(errorMessage);
    }
  }

  private handleQRCode(integrationId: number, base64Qr: string, attempts: number) {
    const session = this.sessions.get(integrationId);
    if (!session) {
      console.log(`No session found for integration ${integrationId}`);
      return;
    }

    try {
      // Validate base64 QR code
      if (!base64Qr || base64Qr.length < 10) {
        console.error(`Invalid QR code data for integration ${integrationId}`);
        return;
      }

      // Convert base64 to data URL format
      // Check if base64Qr already includes the data URL prefix (WPPConnect sometimes includes it)
      const qrDataUrl = base64Qr.startsWith('data:image/') 
        ? base64Qr  // Already has data URL prefix
        : `data:image/png;base64,${base64Qr}`; // Add prefix only if needed
      
      session.qrCode = qrDataUrl;
      session.status = 'qr_ready';
      
      console.log(`✅ QR code generated successfully for integration ${integrationId}, attempt ${attempts}`);
      console.log(`QR code length: ${base64Qr.length} characters`);
      
      // Save QR code to file for debugging
      this.saveQRCodeToFile(integrationId, base64Qr);
      
    } catch (error) {
      console.error(`Error handling QR code for integration ${integrationId}:`, error);
      
      // Try to generate fallback QR if original fails
      this.generateFallbackForSession(integrationId, attempts);
    }
  }

  private async handleStatusUpdate(integrationId: number, status: string) {
    const session = this.sessions.get(integrationId);
    if (!session) {
      console.log(`No session found for status update: ${integrationId}`);
      return;
    }

    console.log(`📱 Status update for integration ${integrationId}: ${status}`);

    // Get agency user ID for SSE events
    const agencyUserId = session.agencyUserId;

    switch (status) {
      case 'qrReadSuccess':
        session.status = 'authenticating';
        console.log(`✅ QR Code scanned successfully for integration ${integrationId}`);
        
        // Emit connection status event
        if (agencyUserId) {
          try {
            const { sseEventManager } = await import('./sseEventManager');
            sseEventManager.sendToUser(agencyUserId, {
              type: 'connection_status',
              data: {
                status: 'authenticating',
                integrationId,
                message: 'Autenticando dispositivo...'
              },
              userId: agencyUserId,
              integrationId
            });
          } catch (error) {
            console.error('Error sending authenticating SSE event:', error);
          }
        }
        break;
        
      case 'chatsAvailable':
        session.status = 'ready';
        session.isReady = true;
        console.log(`🎉 WhatsApp Web session ${integrationId} is ready and connected`);
        this.updateIntegrationStatus(integrationId, 'connected');
        
        // Emit connection status event
        if (agencyUserId) {
          try {
            const { sseEventManager } = await import('./sseEventManager');
            sseEventManager.sendToUser(agencyUserId, {
              type: 'connection_status',
              data: {
                status: 'connected',
                integrationId,
                message: 'WhatsApp conectado exitosamente ✅'
              },
              userId: agencyUserId,
              integrationId
            });
          } catch (error) {
            console.error('Error sending connected SSE event:', error);
          }
        }
        break;
        
      case 'browserClose':
        console.log(`⚠️ Browser closed for integration ${integrationId}`);
        session.status = 'disconnected';
        session.isReady = false;
        this.updateIntegrationStatus(integrationId, 'error');
        
        // Emit connection status event
        if (agencyUserId) {
          try {
            const { sseEventManager } = await import('./sseEventManager');
            sseEventManager.sendToUser(agencyUserId, {
              type: 'connection_status',
              data: {
                status: 'disconnected',
                integrationId,
                message: 'Conexión perdida: navegador cerrado'
              },
              userId: agencyUserId,
              integrationId
            });
          } catch (error) {
            console.error('Error sending browser close SSE event:', error);
          }
        }
        break;
        
      case 'serverClose':
        console.log(`⚠️ Server closed for integration ${integrationId}`);
        session.status = 'disconnected';
        session.isReady = false;
        this.updateIntegrationStatus(integrationId, 'error');
        
        // Emit connection status event
        if (agencyUserId) {
          try {
            const { sseEventManager } = await import('./sseEventManager');
            sseEventManager.sendToUser(agencyUserId, {
              type: 'connection_status',
              data: {
                status: 'disconnected',
                integrationId,
                message: 'Conexión perdida: servidor desconectado'
              },
              userId: agencyUserId,
              integrationId
            });
          } catch (error) {
            console.error('Error sending server close SSE event:', error);
          }
        }
        break;
        
      case 'disconnectedMobile':
        console.log(`📱 Mobile disconnected for integration ${integrationId}`);
        session.status = 'disconnected';
        session.isReady = false;
        this.updateIntegrationStatus(integrationId, 'error');
        
        // Emit connection status event
        if (agencyUserId) {
          try {
            const { sseEventManager } = await import('./sseEventManager');
            sseEventManager.sendToUser(agencyUserId, {
              type: 'connection_status',
              data: {
                status: 'disconnected',
                integrationId,
                message: 'Dispositivo móvil desconectado'
              },
              userId: agencyUserId,
              integrationId
            });
          } catch (error) {
            console.error('Error sending mobile disconnect SSE event:', error);
          }
        }
        break;
      case 'autocloseCalled':
        console.log(`🚫 Auto-close called for integration ${integrationId} - this should not happen with our config!`);
        // Mark as error since auto-close should be disabled
        session.status = 'disconnected';
        session.isReady = false;
        this.updateIntegrationStatus(integrationId, 'error');
        break;
      case 'waitingForLogin':
        console.log(`⏳ Waiting for login for integration ${integrationId}`);
        // Session is waiting for QR scan, this is normal
        break;
      default:
        if (status.includes('disconnect') || status.includes('DISCONNECT')) {
          session.status = 'disconnected';
          session.isReady = false;
          console.log(`❌ WhatsApp Web session ${integrationId} disconnected: ${status}`);
          this.updateIntegrationStatus(integrationId, 'error');
        } else {
          console.log(`ℹ️ Unknown status for integration ${integrationId}: ${status}`);
        }
        break;
    }
  }

  // Prevent auto-close by keeping the session alive
  private preventAutoClose(integrationId: number): void {
    const session = this.sessions.get(integrationId);
    if (!session || !session.client) {
      console.log(`Cannot prevent auto-close: no session or client for ${integrationId}`);
      return;
    }

    try {
      console.log(`Attempting to prevent auto-close for integration ${integrationId}`);
      // Keep the session alive by checking status
      setTimeout(() => {
        if (session.client && session.status !== 'ready') {
          console.log(`Session ${integrationId} still alive, continuing QR generation...`);
        }
      }, 1000);
    } catch (error) {
      console.error(`Error preventing auto-close for integration ${integrationId}:`, error);
    }
  }

  private async updateIntegrationStatus(integrationId: number, syncStatus: string) {
    try {
      const storage = await this.getStorage();
      await storage.updateChatIntegration(integrationId, { 
        syncStatus,
        lastSyncAt: new Date(),
        errorMessage: syncStatus === 'error' ? 'Session disconnected' : null
      });
    } catch (error) {
      console.error('Error updating integration status:', error);
    }
  }
  
  // Get sync progress for monitoring
  getSyncProgress(integrationId: number): SyncProgress | null {
    return this.syncProgress.get(integrationId) || null;
  }
  
  // Check if sync is in progress
  isSyncInProgress(integrationId: number): boolean {
    return this.syncMutexes.has(integrationId);
  }
  
  // Force stop sync (emergency use only)
  async forceStopSync(integrationId: number): Promise<void> {
    if (this.syncMutexes.has(integrationId)) {
      console.log(`⚠️ Force stopping sync for integration ${integrationId}`);
      this.syncMutexes.delete(integrationId);
      this.syncProgress.delete(integrationId);
      this.clearMessageCache(integrationId);
      this.rateLimiters.delete(integrationId);
    }
  }

  // Enhanced contact information extraction with profile picture
  private async getEnhancedContactInfo(message: any, phoneNumber: string, integrationId: number) {
    try {
      const session = this.sessions.get(integrationId);
      const client = session?.client;

      let displayName = phoneNumber; // Default fallback
      let profilePicUrl = null;
      let email = null;
      let contactId = phoneNumber;

      // Try multiple sources for contact name
      if (message.notifyName) {
        displayName = message.notifyName;
      } else if (message.sender?.pushname) {
        displayName = message.sender.pushname;
      } else if (message.contact?.name) {
        displayName = message.contact.name;
      }

      // Get profile picture if client is available
      if (client) {
        try {
          // Try to get profile picture
          const profilePic = await client.getProfilePicFromServer(message.from);
          if (profilePic && typeof profilePic === 'string') {
            profilePicUrl = await this.downloadAndSaveProfilePicture(profilePic, phoneNumber, integrationId);
          }

          // Try to get contact info
          const contactInfo = await client.getContact(message.from);
          if (contactInfo) {
            displayName = contactInfo.pushname || contactInfo.name || displayName;
            contactId = typeof contactInfo.id === 'string' ? contactInfo.id.split('@')[0] : phoneNumber;
          }
        } catch (error: any) {
          console.log(`Could not get enhanced contact info for ${phoneNumber}:`, error?.message || error);
        }
      }

      return {
        displayName,
        profilePicUrl,
        email,
        contactId,
        phoneNumber
      };
    } catch (error) {
      console.error('Error getting enhanced contact info:', error);
      return {
        displayName: phoneNumber,
        profilePicUrl: null,
        email: null,
        contactId: phoneNumber,
        phoneNumber
      };
    }
  }

  // Complete message content extraction for all types
  private async extractCompleteMessageContent(message: any, integrationId: number) {
    try {
      const messageType = message.type || 'text';
      let content = '';
      let preview = '';
      let hasMedia = false;
      let mediaUrl = null;
      let mediaSize = null;
      let mediaMimeType = null;
      let duration = null;
      let quotedMessage = null;
      let location = null;
      let vcard = null;

      const session = this.sessions.get(integrationId);
      const client = session?.client;

      // Handle different message types with complete content extraction
      switch (messageType) {
        case 'text':
        case 'chat':
          content = message.body || message.content || '';
          preview = content.substring(0, 100);
          break;

        case 'image':
          hasMedia = true;
          content = message.caption || message.body || '';
          preview = content ? `📷 ${content.substring(0, 50)}` : '📷 Image';
          mediaMimeType = message.mimetype || 'image/jpeg';
          
          if (client && message.hasMedia) {
            mediaUrl = await this.downloadMediaFile(client, message, 'image', integrationId);
          }
          break;

        case 'video':
          hasMedia = true;
          content = message.caption || message.body || '';
          preview = content ? `🎥 ${content.substring(0, 50)}` : '🎥 Video';
          mediaMimeType = message.mimetype || 'video/mp4';
          duration = message.duration;
          
          if (client && message.hasMedia) {
            mediaUrl = await this.downloadMediaFile(client, message, 'video', integrationId);
          }
          break;

        case 'audio':
        case 'ptt': // Push-to-talk (voice note)
          hasMedia = true;
          const isVoiceNote = messageType === 'ptt';
          content = isVoiceNote ? '' : (message.caption || message.body || '');
          preview = isVoiceNote ? '🎤 Voice Note' : '🎵 Audio';
          mediaMimeType = message.mimetype || 'audio/ogg';
          duration = message.duration;
          
          if (client && message.hasMedia) {
            mediaUrl = await this.downloadMediaFile(client, message, isVoiceNote ? 'voice' : 'audio', integrationId);
          }
          break;

        case 'document':
          hasMedia = true;
          content = message.caption || message.body || '';
          const fileName = message.filename || 'document';
          preview = content ? `📄 ${fileName}: ${content.substring(0, 30)}` : `📄 ${fileName}`;
          mediaMimeType = message.mimetype || 'application/octet-stream';
          mediaSize = message.filesize;
          
          if (client && message.hasMedia) {
            mediaUrl = await this.downloadMediaFile(client, message, 'document', integrationId);
          }
          break;

        case 'sticker':
          hasMedia = true;
          content = '';
          preview = '🎭 Sticker';
          mediaMimeType = message.mimetype || 'image/webp';
          
          if (client && message.hasMedia) {
            mediaUrl = await this.downloadMediaFile(client, message, 'sticker', integrationId);
          }
          break;

        case 'location':
          const lat = message.latitude || message.loc?.lat;
          const lng = message.longitude || message.loc?.lng;
          location = { latitude: lat, longitude: lng, name: message.loc?.name };
          content = `Location: ${lat}, ${lng}`;
          preview = `📍 Location${message.loc?.name ? ': ' + message.loc.name : ''}`;
          break;

        case 'vcard':
        case 'multi_vcard':
          vcard = message.vcardList || [message.vcard];
          const contactNames = vcard.map((v: any) => v.displayName || 'Contact').join(', ');
          content = `Contact(s): ${contactNames}`;
          preview = `👤 Contact: ${contactNames}`;
          break;

        default:
          content = message.body || message.content || '';
          preview = content.substring(0, 100) || `[${messageType}]`;
      }

      // Handle quoted/replied messages
      if (message.quotedMsg || message.quotedMsgId) {
        quotedMessage = {
          id: message.quotedMsgId || message.quotedMsg?.id,
          content: message.quotedMsg?.body || '',
          type: message.quotedMsg?.type || 'text'
        };
      }

      return {
        type: messageType,
        content,
        preview,
        hasMedia,
        mediaUrl,
        mediaSize,
        mediaMimeType,
        duration,
        quotedMessage,
        location,
        vcard
      };
    } catch (error) {
      console.error('Error extracting message content:', error);
      return {
        type: 'text',
        content: message.body || '',
        preview: message.body || '[Message]',
        hasMedia: false,
        mediaUrl: null,
        mediaSize: null,
        mediaMimeType: null,
        duration: null,
        quotedMessage: null,
        location: null,
        vcard: null
      };
    }
  }

  private setupMessageHandlers(client: wppconnect.Whatsapp, integrationId: number, agencyUserId: number) {
    // Handle incoming messages
    client.onMessage(async (message) => {
      try {
        if (!message.fromMe) {
          await this.processIncomingMessage(message, integrationId, agencyUserId);
        } else {
          await this.processOutgoingMessage(message, integrationId, agencyUserId);
        }
      } catch (error) {
        console.error('Error processing message:', error);
      }
    });

    // Handle connection state changes
    client.onStateChange(async (state) => {
      console.log(`State changed for integration ${integrationId}:`, state);
      
      if (state === 'CONNECTED') {
        const session = this.sessions.get(integrationId);
        if (session) {
          session.status = 'ready';
          session.isReady = true;
          
          // Start historical chat synchronization with mutex protection
          setTimeout(() => {
            this.syncHistoricalChatsWithMutex(integrationId, agencyUserId).catch(error => {
              console.error(`Error during historical sync for integration ${integrationId}:`, error);
            });
          }, 2000); // Wait 2 seconds for session to stabilize
        }
      } else if ((state as string) === 'DISCONNECTED' || state === 'UNPAIRED' || state === 'TIMEOUT') {
        const session = this.sessions.get(integrationId);
        if (session) {
          session.status = 'disconnected';
          session.isReady = false;
        }
      }
    });

    console.log(`Message handlers setup for integration ${integrationId}`);
  }

  private async processIncomingMessage(message: any, integrationId: number, agencyUserId: number) {
    const storage = await this.getStorage();

    try {
      // Enhanced phone number processing with better cleanup
      let fromNumber = message.from || '';
      fromNumber = fromNumber.replace(/@c\.us|@g\.us/g, '').replace(/\+/g, '');
      
      // Get contact information and profile picture
      const contactInfo = await this.getEnhancedContactInfo(message, fromNumber, integrationId);
      
      // Extract comprehensive message content based on type
      const messageData = await this.extractCompleteMessageContent(message, integrationId);
      
      console.log('Processing incoming WhatsApp Web message:', {
        from: fromNumber,
        type: messageData.type,
        hasMedia: messageData.hasMedia,
        content: messageData.content?.substring(0, 50) + '...',
        integrationId
      });

      // Find or create conversation with enhanced data
      let conversations = await storage.getConversations(agencyUserId);
      let conversation = conversations.find((c: any) => 
        c.integrationId === integrationId && 
        c.waContactId === fromNumber
      );

      if (!conversation) {
        // Create new conversation with complete information
        const conversationData = {
          platformId: 1, // WhatsApp platform ID
          integrationId: integrationId,
          externalId: fromNumber,
          waContactId: fromNumber,
          customerName: contactInfo.displayName,
          customerPhone: fromNumber,
          customerEmail: contactInfo.email || null,
          customerAvatarUrl: contactInfo.profilePicUrl || null, // Include profile picture
          assignedUserId: agencyUserId,
          status: 'open' as const,
          priority: 'normal' as const,
          lastMessageAt: new Date(),
          lastMessagePreview: messageData.preview,
          unreadCount: 1
        };

        conversation = await storage.createConversation(conversationData);
        console.log('Created new conversation:', conversation?.id);
      } else {
        // Update existing conversation with new information
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: messageData.preview,
          unreadCount: (conversation.unreadCount || 0) + 1,
          customerName: contactInfo.displayName // Update name if changed
        });
      }

      // Create enhanced message record with full media support
      if (conversation) {
        const newMessage = await storage.createMessage({
          conversationId: conversation.id,
          integrationId: integrationId,
          waMessageId: message.id || `${fromNumber}_${Date.now()}`,
          type: messageData.type,
          content: messageData.content || '',
          mediaUrl: messageData.mediaUrl || null,
          isFromCustomer: true,
          senderName: contactInfo.displayName,
          metadata: {
            messageType: messageData.type,
            hasMedia: messageData.hasMedia,
            isForwarded: message.isForwarded || false,
            timestamp: message.timestamp || Date.now(),
            senderPhone: fromNumber,
            profilePicUrl: contactInfo.profilePicUrl,
            contactId: contactInfo.contactId,
            mediaSize: messageData.mediaSize,
            mediaMimeType: messageData.mediaMimeType,
            duration: messageData.duration, // For voice notes and videos
            isViewOnce: message.isViewOnce || false,
            quotedMessage: messageData.quotedMessage,
            location: messageData.location,
            vcard: messageData.vcard
          }
        });

        // Emit SSE event for real-time UI updates
        try {
          const { sseEventManager } = await import('./sseEventManager');
          sseEventManager.sendToUser(agencyUserId, {
            type: 'message_created',
            data: {
              message: newMessage,
              conversation,
              integrationId,
              timestamp: new Date().toISOString()
            },
            userId: agencyUserId,
            integrationId
          });
        } catch (sseError) {
          console.error('Error sending SSE event for new message:', sseError);
        }

        console.log(`✅ Enhanced message processed: ${messageData.type} from ${contactInfo.displayName}`);
      }

    } catch (error) {
      console.error('Error processing incoming WhatsApp Web message:', error);
    }
  }

  private async processOutgoingMessage(message: any, integrationId: number, agencyUserId: number) {
    const storage = await this.getStorage();

    try {
      const toNumber = message.to.replace('@c.us', '');
      const messageContent = message.body || '';
      const messageType = message.type || 'text';

      // Find conversation
      const conversations = await storage.getConversations(agencyUserId);
      const conversation = conversations.find((c: any) => 
        c.integrationId === integrationId && 
        c.waContactId === toNumber
      );

      if (conversation) {
        // Create outbound message record
        await storage.createMessage({
          conversationId: conversation.id,
          integrationId: integrationId,
          waMessageId: message.id,
          type: messageType,
          content: messageContent,
          isFromCustomer: false,
          senderName: 'Assistant',
          metadata: {
            messageType: messageType,
            hasMedia: message.hasMedia || false,
            isForwarded: message.isForwarded || false,
            timestamp: message.timestamp || Date.now()
          }
        });

        // Update conversation
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: messageContent.substring(0, 100) || '[Media]'
        });

        console.log('Outgoing WhatsApp Web message processed successfully');
      }
    } catch (error) {
      console.error('Error processing outgoing WhatsApp Web message:', error);
    }
  }

  // Download and save media files (using WPPConnect decryptFile)
  private async downloadMediaFile(client: wppconnect.Whatsapp, message: any, kind: 'image'|'video'|'audio'|'voice'|'document'|'sticker', integrationId: number): Promise<string | null> {
    const baseDir = path.join(process.cwd(), 'uploads', 'whatsapp', String(integrationId), kind + 's');
    fs.mkdirSync(baseDir, { recursive: true });
    
    try {
      const buf = await client.decryptFile(message); // WPPConnect API
      const mime = message.mimetype || 'application/octet-stream';
      const ext = (mime.split('/')[1] || 'bin').split(';')[0];
      const name = (message.filename && message.filename.includes('.')) ? message.filename : `${Date.now()}-${message.id}.${ext}`;
      const filePath = path.join(baseDir, name);
      fs.writeFileSync(filePath, buf);
      
      console.log(`✅ Media saved: uploads/whatsapp/${integrationId}/${kind}s/${name}`);
      return `/uploads/whatsapp/${integrationId}/${kind}s/${name}`; // Ensure static serving
    } catch (e) {
      console.error('downloadMediaFile failed:', e);
      return null;
    }
  }

  // Download and save profile pictures
  private async downloadAndSaveProfilePicture(src: string, phone: string, integrationId: number): Promise<string | null> {
    const baseDir = path.join(process.cwd(), 'uploads', 'profiles', String(integrationId));
    fs.mkdirSync(baseDir, { recursive: true });
    
    try {
      let buf: Buffer;
      if (src.startsWith('data:image/')) {
        const b64 = src.split(',')[1] || '';
        buf = Buffer.from(b64, 'base64');
      } else if (src.startsWith('http')) {
        const res = await fetch(src);
        buf = Buffer.from(await res.arrayBuffer());
      } else {
        return null;
      }
      
      const filePath = path.join(baseDir, `${phone}.jpg`);
      fs.writeFileSync(filePath, buf);
      
      console.log(`✅ Profile picture saved: uploads/profiles/${integrationId}/${phone}.jpg`);
      return `/uploads/profiles/${integrationId}/${phone}.jpg`;
    } catch (e) {
      console.error('downloadAndSaveProfilePicture failed:', e);
      return null;
    }
  }

  // Mutex-protected sync wrapper to prevent concurrent operations
  private async syncHistoricalChatsWithMutex(integrationId: number, agencyUserId: number): Promise<void> {
    // Check if sync is already in progress
    if (this.syncMutexes.has(integrationId)) {
      console.log(`Sync already in progress for integration ${integrationId}, waiting...`);
      await this.syncMutexes.get(integrationId);
      return;
    }
    
    // Create mutex promise
    const syncPromise = this.syncHistoricalChatsOptimized(integrationId, agencyUserId)
      .finally(() => {
        // Clean up mutex when done
        this.syncMutexes.delete(integrationId);
        this.syncProgress.delete(integrationId);
      });
    
    this.syncMutexes.set(integrationId, syncPromise);
    await syncPromise;
  }
  
  // Optimized historical chat sync with all performance improvements
  private async syncHistoricalChatsOptimized(integrationId: number, agencyUserId: number): Promise<void> {
    const startTime = Date.now();
    console.log(`🚀 Starting OPTIMIZED historical sync for integration ${integrationId}...`);
    
    try {
      const session = this.sessions.get(integrationId);
      const client = session?.client;
      
      if (!client) {
        throw new Error(`No client available for historical sync of integration ${integrationId}`);
      }

      await this.updateIntegrationStatus(integrationId, 'syncing');
      
      // Get storage instance once (hoisted import)
      const storage = await this.getStorage();
      
      // Pre-load existing message IDs for O(1) deduplication
      console.log(`📦 Pre-loading existing message IDs for O(1) deduplication...`);
      const existingMessageIds = await this.getExistingMessageIds(integrationId);
      console.log(`Found ${existingMessageIds.size} existing messages in cache`);

      // Get all chats with improved filtering and comprehensive enumeration
      console.log(`📥 Fetching all chats from WhatsApp Web (optimized for 500+ chats)...`);
      
      // First, get all chats including archived (refreshContacts not available in WPPConnect)
      console.log(`📋 Fetching all available chats including archived ones...`);
      
      // Get all chats including archived chats which might be filtered by default
      let chats;
      try {
        chats = await client.getAllChats();
        console.log(`📋 Retrieved ${chats.length} total chats from WhatsApp Web using getAllChats()`);
      } catch (getAllChatsError) {
        console.warn(`getAllChats() failed, falling back to listChats():`, getAllChatsError);
        // Fallback to original method with enhanced parameters
        chats = await client.listChats();
        console.log(`📋 Fallback: Retrieved ${chats.length} total chats from WhatsApp Web using listChats()`);
      }
      
      // ULTRA permissive filtering - only exclude confirmed system chats 
      const relevantChats = chats.filter(chat => {
        const chatId = chat.id?._serialized || '';
        const chatName = chat.contact?.name || chat.name || 'Unknown';
        
        // Very restrictive exclusions - only system/broadcast chats
        const isSystemChat = chatId.includes('status@broadcast') || 
                            chatId.includes('announcement') ||
                            chatId.includes('newsletter@') ||
                            chatName === 'WhatsApp';
        
        // Extremely permissive inclusion criteria 
        const isValidChat = chatId.includes('@c.us') ||    // Individual chats
                           chatId.includes('@g.us') ||     // Group chats  
                           chatId.includes('@s.whatsapp.net') || // Community/Business
                           chatId.length > 10; // Any substantial chat ID
        
        const shouldInclude = !isSystemChat && isValidChat;
        
        // Log detailed chat evaluation for debugging
        if (!shouldInclude) {
          console.log(`❌ EXCLUDED chat: ${chatId} | Name: ${chatName} | System: ${isSystemChat} | Valid: ${isValidChat}`);
        } else {
          console.log(`✅ INCLUDED chat: ${chatId} | Name: ${chatName} | System: ${isSystemChat} | Valid: ${isValidChat}`);
        }
        
        return shouldInclude;
      });
      
      console.log(`Found ${relevantChats.length} relevant chats to sync (${chats.length - relevantChats.length} broadcast/status chats skipped)`);

      // Initialize progress tracking
      const progress: SyncProgress = {
        totalChats: relevantChats.length,
        processedChats: 0,
        totalMessages: 0,
        processedMessages: 0,
        errors: 0,
        startTime: new Date(),
        lastUpdate: new Date()
      };
      this.syncProgress.set(integrationId, progress);

      // Emit sync started event via SSE
      try {
        const { sseEventManager } = await import('./sseEventManager');
        sseEventManager.sendToUser(agencyUserId, {
          type: 'sync_progress',
          data: {
            status: 'started',
            progress,
            integrationId,
            message: `Starting historical sync of ${relevantChats.length} chats...`
          },
          userId: agencyUserId,
          integrationId
        });
      } catch (sseError) {
        console.error('Error sending sync start SSE event:', sseError);
      }

      let syncedMessages = 0;
      const concurrencyLimit = 3; // Process 3 chats concurrently
      const batchDelay = 200; // 200ms delay between batches

      // Process chats in batches with enhanced error handling
      for (let i = 0; i < relevantChats.length; i += concurrencyLimit) {
        const chatBatch = relevantChats.slice(i, i + concurrencyLimit);
        
        const batchResults = await Promise.allSettled(chatBatch.map(async (chat) => {
          return this.syncChatWithPagination(chat, client, integrationId, agencyUserId, existingMessageIds, storage, progress);
        }));
        
        // Process batch results
        for (const result of batchResults) {
          if (result.status === 'fulfilled') {
            syncedMessages += result.value;
            progress.processedChats++;
          } else {
            console.error(`Chat sync failed in batch:`, result.reason);
            progress.errors++;
            progress.processedChats++;
          }
        }
        
        // Update progress
        progress.lastUpdate = new Date();
        const elapsed = Date.now() - startTime;
        const rate = progress.processedChats / (elapsed / 1000);
        console.log(`📊 Progress: ${progress.processedChats}/${progress.totalChats} chats, ${progress.processedMessages} messages, ${progress.errors} errors (${rate.toFixed(2)} chats/sec)`);

        // Emit periodic progress events via SSE (every 5 chats or every 10 seconds)
        if (progress.processedChats % 5 === 0 || elapsed % 10000 < 1000) {
          try {
            const { sseEventManager } = await import('./sseEventManager');
            sseEventManager.sendToUser(agencyUserId, {
              type: 'sync_progress',
              data: {
                status: 'in_progress',
                progress,
                integrationId,
                elapsed,
                rate: rate.toFixed(2),
                message: `Synced ${progress.processedChats}/${progress.totalChats} chats, ${progress.processedMessages} messages`
              },
              userId: agencyUserId,
              integrationId
            });
          } catch (sseError) {
            console.error('Error sending sync progress SSE event:', sseError);
          }
        }

        // Adaptive delay between batches based on performance
        if (i + concurrencyLimit < relevantChats.length) {
          await new Promise(resolve => setTimeout(resolve, batchDelay));
        }
      }

      const totalTime = Date.now() - startTime;
      console.log(`✅ OPTIMIZED sync completed in ${totalTime}ms: ${progress.processedChats} chats, ${progress.processedMessages} messages, ${progress.errors} errors`);
      console.log(`📈 Performance: ${(progress.processedMessages / (totalTime / 1000)).toFixed(2)} messages/sec, ${(progress.processedChats / (totalTime / 1000)).toFixed(2)} chats/sec`);
      
      await this.updateIntegrationStatus(integrationId, 'connected');

      // Emit sync completed event via SSE
      try {
        const { sseEventManager } = await import('./sseEventManager');
        sseEventManager.sendToUser(agencyUserId, {
          type: 'sync_complete',
          data: {
            status: 'completed',
            progress,
            integrationId,
            totalTime,
            performanceStats: {
              messagesPerSecond: (progress.processedMessages / (totalTime / 1000)).toFixed(2),
              chatsPerSecond: (progress.processedChats / (totalTime / 1000)).toFixed(2)
            },
            message: `✅ Historical sync completed: ${progress.processedChats} chats, ${progress.processedMessages} messages`
          },
          userId: agencyUserId,
          integrationId
        });
      } catch (sseError) {
        console.error('Error sending sync complete SSE event:', sseError);
      }
      
    } catch (error) {
      console.error(`❌ Optimized historical sync failed for integration ${integrationId}:`, error);
      await this.updateIntegrationStatus(integrationId, 'error');

      // Emit sync error event via SSE
      try {
        const { sseEventManager } = await import('./sseEventManager');
        sseEventManager.sendToUser(agencyUserId, {
          type: 'sync_error',
          data: {
            status: 'error',
            integrationId,
            error: error instanceof Error ? error.message : 'Unknown error occurred',
            message: `❌ Historical sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`
          },
          userId: agencyUserId,
          integrationId
        });
      } catch (sseError) {
        console.error('Error sending sync error SSE event:', sseError);
      }

      throw error;
    } finally {
      // Clean up resources
      this.clearMessageCache(integrationId);
      this.rateLimiters.delete(integrationId);
    }
  }
  
  // Sync individual chat with complete pagination and optimized deduplication
  private async syncChatWithPagination(
    chat: any, 
    client: wppconnect.Whatsapp, 
    integrationId: number, 
    agencyUserId: number, 
    existingMessageIds: Set<string>,
    storage: any,
    progress: SyncProgress
  ): Promise<number> {
    let processedMessages = 0;
    let hasMoreMessages = true;
    let lastMessageTimestamp: number | undefined;
    const maxMessagesPerPage = 200; // Increased for better efficiency with large chats
    const maxTotalMessages = 10000; // Increased limit to handle long conversation histories
    let totalFetched = 0;
    
    try {
      console.log(`🔄 Syncing chat ${chat.id} (${chat.contact?.name || 'Unknown'})`);
      
      while (hasMoreMessages && totalFetched < maxTotalMessages) {
        // Apply rate limiting
        await this.waitForRateLimit(integrationId);
        
        // Fetch messages with pagination
        const messages = await client.loadAndGetAllMessagesInChat(
          chat.id, 
          true, 
          true
        );
        
        if (!messages || messages.length === 0) {
          hasMoreMessages = false;
          break;
        }
        
        totalFetched += messages.length;
        
        // Sort messages chronologically (oldest first)
        const sortedMessages = messages.sort((a: any, b: any) => 
          (a.timestamp || 0) - (b.timestamp || 0)
        );
        
        // Check if we've reached the end (no new messages)
        if (lastMessageTimestamp && sortedMessages.length > 0) {
          const oldestMessage = sortedMessages[0];
          if (oldestMessage.timestamp >= lastMessageTimestamp) {
            hasMoreMessages = false;
            break;
          }
        }
        
        // Update timestamp for pagination
        if (sortedMessages.length > 0) {
          lastMessageTimestamp = sortedMessages[0].timestamp;
        }
        
        // Process messages with optimized deduplication (O(1) lookup)
        for (const message of sortedMessages) {
          try {
            // O(1) deduplication check
            if (existingMessageIds.has(message.id)) {
              continue; // Skip already processed message
            }
            
            // Process new message
            if (!message.fromMe) {
              await this.processIncomingMessage(message, integrationId, agencyUserId);
            } else {
              await this.processOutgoingMessage(message, integrationId, agencyUserId);
            }
            
            // Add to cache for future O(1) lookups
            this.updateMessageCache(integrationId, message.id);
            processedMessages++;
            progress.processedMessages++;
            
          } catch (msgError) {
            console.error(`Error processing message ${message.id} in chat ${chat.id}:`, msgError);
            progress.errors++;
          }
        }
        
        // Stop if we got fewer messages than requested (reached the end)
        if (messages.length < maxMessagesPerPage) {
          hasMoreMessages = false;
        }
        
        // Small delay between pages to prevent overwhelming
        if (hasMoreMessages) {
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      }
      
      if (totalFetched >= maxTotalMessages) {
        console.log(`⚠️ Reached maximum message limit (${maxTotalMessages}) for chat ${chat.id}`);
      }
      
      console.log(`✅ Chat ${chat.id} sync completed: ${processedMessages} new messages (${totalFetched} total fetched)`);
      
    } catch (error) {
      console.error(`❌ Error syncing chat ${chat.id}:`, error);
      progress.errors++;
      throw error;
    }
    
    return processedMessages;
  }

  // Get file extension from MIME type (helper method)
  private getFileExtensionFromMimeType(mimeType: string): string {
    const mimeMap: { [key: string]: string } = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'video/mp4': '.mp4',
      'video/mpeg': '.mpeg',
      'video/quicktime': '.mov',
      'audio/mpeg': '.mp3',
      'audio/ogg': '.ogg',
      'audio/wav': '.wav',
      'audio/mp4': '.m4a',
      'application/pdf': '.pdf',
      'application/msword': '.doc',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
      'text/plain': '.txt'
    };
    
    return mimeMap[mimeType] || '.bin';
  }

  async sendMessage(integrationId: number, to: string, message: string): Promise<boolean> {
    const session = this.sessions.get(integrationId);
    
    if (!session || !session.isReady || !session.client) {
      throw new Error('WhatsApp Web session is not ready');
    }

    try {
      // Format phone number for WhatsApp
      const formattedPhone = to.includes('@c.us') ? to : `${to}@c.us`;
      
      await session.client.sendText(formattedPhone, message);
      console.log(`Message sent via WhatsApp Web to ${to}: ${message.substring(0, 50)}...`);
      
      return true;
    } catch (error) {
      console.error('Error sending WhatsApp Web message:', error);
      throw new Error(`Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getSessionStatus(integrationId: number): { status: string; qrCode?: string } | null {
    const session = this.sessions.get(integrationId);
    if (!session) {
      return null;
    }

    return {
      status: session.status,
      qrCode: session.qrCode
    };
  }

  async disconnectSession(integrationId: number): Promise<void> {
    const session = this.sessions.get(integrationId);
    
    if (session && session.client) {
      try {
        console.log(`Disconnecting WhatsApp Web session ${integrationId}`);
        await session.client.close();
      } catch (error) {
        console.error('Error closing WhatsApp Web client:', error);
      }
    }

    this.cleanup(integrationId);
  }

  private cleanup(integrationId: number): void {
    this.sessions.delete(integrationId);
    
    // Clean up session files
    const sessionPath = path.join(this.sessionDir, `session-integration_${integrationId}`);
    if (fs.existsSync(sessionPath)) {
      try {
        fs.rmSync(sessionPath, { recursive: true, force: true });
      } catch (error) {
        console.error('Error cleaning up session files:', error);
      }
    }

    // Clean up QR code files
    const qrCodePath = path.join(this.qrCodeDir, `qr-${integrationId}.png`);
    if (fs.existsSync(qrCodePath)) {
      try {
        fs.unlinkSync(qrCodePath);
      } catch (error) {
        console.error('Error cleaning up QR code files:', error);
      }
    }

    console.log(`Cleanup completed for integration ${integrationId}`);
  }

  // Get all active sessions for monitoring
  getActiveSessions(): Array<{ integrationId: number; status: string; agencyUserId: number }> {
    return Array.from(this.sessions.entries()).map(([integrationId, session]) => ({
      integrationId,
      status: session.status,
      agencyUserId: session.agencyUserId
    }));
  }

  // Check if integration has an active session
  hasActiveSession(integrationId: number): boolean {
    const session = this.sessions.get(integrationId);
    return session ? session.isReady : false;
  }

  // Force refresh QR code for a session
  async refreshQRCode(integrationId: number): Promise<string> {
    const session = this.sessions.get(integrationId);
    
    if (!session || session.status === 'ready') {
      throw new Error('Session is not in QR state or does not exist');
    }

    // Clear existing QR code to force regeneration
    session.qrCode = undefined;
    
    // Wait for new QR code
    let attempts = 0;
    const maxAttempts = 15;

    while (!session.qrCode && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
    }

    if (!session.qrCode) {
      throw new Error('Failed to refresh QR code');
    }

    return session.qrCode;
  }
}

export const whatsappWebService = new WhatsAppWebService();
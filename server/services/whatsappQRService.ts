import { 
  makeWASocket, 
  useMultiFileAuthState, 
  DisconnectReason,
  WASocket,
  WAMessage,
  ConnectionState,
  AuthenticationState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import QRCode from 'qrcode';
import { storage } from '../storage';
import { InsertConversation, InsertMessage } from '@shared/schema';
import * as fs from 'fs';
import * as path from 'path';
import pino from 'pino';
import { websocketService } from './websocketService';

// Baileys logger
const logger = pino({ level: 'warn' });

interface WhatsAppQRIntegration {
  integrationId: number;
  socket: WASocket | null;
  qrCode?: string;
  status: 'disconnected' | 'qr_required' | 'connecting' | 'connected' | 'error';
  organizationId: number;
  authState?: AuthenticationState;
  sessionPath: string;
}

class WhatsAppQRService {
  private integrations = new Map<number, WhatsAppQRIntegration>();
  private initialized = false;
  
  async initializeService(): Promise<void> {
    if (this.initialized) return;
    
    try {
      console.log('📱 Initializing WhatsApp QR Service - loading integrations from database');
      
      // Load all WhatsApp QR integrations from database
      const connectedIntegrations = await storage.getAllChatIntegrationsForInit();
      const whatsappQRIntegrations = connectedIntegrations.filter(integration => 
        integration.platform?.name === 'whatsapp_qr' && integration.isConnected
      );
      
      for (const dbIntegration of whatsappQRIntegrations) {
        if (dbIntegration.isConnected) {
          try {
            console.log(`🔄 Restoring WhatsApp QR integration ${dbIntegration.id} for org ${dbIntegration.organizationId}`);
            
            // Create integration object
            const sessionDir = `./uploads/whatsapp/sessions/session_${dbIntegration.id}`;
            const integration: WhatsAppQRIntegration = {
              integrationId: dbIntegration.id,
              socket: null,
              status: 'disconnected',
              organizationId: dbIntegration.organizationId,
              sessionPath: sessionDir
            };

            // Store integration
            this.integrations.set(dbIntegration.id, integration);
            
            // Check if session files exist, if not mark as needing QR
            if (!fs.existsSync(path.join(sessionDir, 'creds.json'))) {
              console.log(`⚠️ Session files missing for integration ${dbIntegration.id}, will need QR reconnection`);
              integration.status = 'qr_required';
              
              // Update database status  
              await storage.updateChatIntegration(dbIntegration.id, {
                status: 'disconnected',
                isConnected: false
              }, dbIntegration.organizationId);
            } else {
              // Try to restore Baileys connection
              try {
                await this.initializeBaileys(integration);
                console.log(`✅ Restored WhatsApp QR integration ${dbIntegration.id} for org ${dbIntegration.organizationId}`);
              } catch (error) {
                console.error(`❌ Failed to restore Baileys connection for integration ${dbIntegration.id}:`, error);
                integration.status = 'error';
                
                // Update database with error status
                await storage.updateChatIntegration(dbIntegration.id, {
                  status: 'error',
                  isConnected: false
                }, dbIntegration.organizationId);
              }
            }
            
          } catch (error) {
            console.error(`❌ Error restoring integration ${dbIntegration.id}:`, error);
          }
        }
      }
      
      this.initialized = true;
      console.log(`🎯 WhatsApp QR Service initialized with ${this.integrations.size} integrations`);
    } catch (error) {
      console.error('❌ Error initializing WhatsApp QR Service:', error);
      this.initialized = true; // Set to true anyway to prevent infinite retry
    }
  }
  
  async createIntegration(params: {
    integrationId: number;
    organizationId: number;
    sessionPath?: string;
  }): Promise<void> {
    const { integrationId, organizationId, sessionPath } = params;
    
    // Clean up existing integration if exists
    await this.destroyIntegration(integrationId);
    
    // Create session directory
    const sessionDir = sessionPath || `./uploads/whatsapp/sessions/session_${integrationId}`;
    
    // Ensure session directory exists
    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }

    const integration: WhatsAppQRIntegration = {
      integrationId,
      socket: null,
      status: 'disconnected',
      organizationId,
      sessionPath: sessionDir
    };

    // Store integration
    this.integrations.set(integrationId, integration);
    
    // Initialize Baileys connection
    try {
      await this.initializeBaileys(integration);
    } catch (error) {
      console.error(`❌ Failed to initialize Baileys for integration ${integrationId}:`, error);
      integration.status = 'error';
      
      // Update database with error status
      await storage.updateChatIntegration(integrationId, {
        status: 'error'
      }, organizationId);
      
      // Remove failed integration
      this.integrations.delete(integrationId);
      
      throw new Error(`Failed to initialize WhatsApp Baileys: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async initializeBaileys(integration: WhatsAppQRIntegration): Promise<void> {
    const { integrationId, organizationId, sessionPath } = integration;
    
    try {
      // Load authentication state
      const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
      integration.authState = state;

      // Create WhatsApp socket
      const socket = makeWASocket({
        auth: state,
        logger,
        printQRInTerminal: false, // We'll handle QR ourselves
        generateHighQualityLinkPreview: true,
        syncFullHistory: false,
        markOnlineOnConnect: true,
      });

      integration.socket = socket;

      // Set up event handlers
      this.setupBaileysEventHandlers(integration, saveCreds);
      
      console.log(`🚀 Baileys socket initialized for integration ${integrationId}`);
      
    } catch (error) {
      console.error(`❌ Error initializing Baileys for integration ${integrationId}:`, error);
      throw error;
    }
  }

  private setupBaileysEventHandlers(
    integration: WhatsAppQRIntegration, 
    saveCreds: () => Promise<void>
  ): void {
    const { socket, integrationId, organizationId } = integration;
    if (!socket) return;

    // Connection updates
    socket.ev.on('connection.update', async (update: Partial<ConnectionState>) => {
      const { connection, lastDisconnect, qr } = update;
      
      try {
        // Handle QR code
        if (qr) {
          console.log(`📱 QR Code generated for integration ${integrationId}`);
          
          // Generate QR code as data URL
          const qrCodeDataURL = await QRCode.toDataURL(qr);
          
          // Update integration status and QR code
          integration.qrCode = qrCodeDataURL;
          integration.status = 'qr_required';
          
          // Update database
          await storage.updateChatIntegration(integrationId, {
            qrCode: qrCodeDataURL,
            qrGeneratedAt: new Date(),
            status: 'qr_required'
          }, organizationId);
          
          console.log(`✅ QR Code stored for integration ${integrationId}`);
        }

        // Handle connection status
        if (connection === 'close') {
          const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
          const isLoggedOut = statusCode === DisconnectReason.loggedOut;
          const isRegistered = integration.authState?.creds?.registered;
          const isInQRPhase = integration.status === 'qr_required' || !isRegistered;
          
          console.log(`📱 Connection closed for integration ${integrationId}:`, {
            statusCode,
            isLoggedOut,
            isRegistered,
            currentStatus: integration.status,
            isInQRPhase
          });
          
          // During QR phase, DON'T reconnect - let the current socket handle QR refreshes
          // Baileys naturally refreshes QR every 20-30s, this is NORMAL behavior
          if (isInQRPhase) {
            console.log(`⏸️ Ignoring close event during QR phase - socket will continue emitting QR refreshes`);
            return; // Keep the current socket alive for QR scanning
          }
          
          // Only reconnect if we have registered credentials and it's not a logout
          if (isRegistered && !isLoggedOut) {
            console.log(`🔄 Reconnecting integration ${integrationId} after close (has registered credentials)`);
            integration.status = 'connecting';
            
            // Properly end the previous socket before creating a new one
            if (integration.socket) {
              try {
                integration.socket.end(undefined);
              } catch (e) {
                console.error(`⚠️ Error ending socket for integration ${integrationId}:`, e);
              }
            }
            
            // Reconnect after a delay
            setTimeout(() => this.initializeBaileys(integration), 3000);
          } else {
            // Logged out or no credentials - disconnect
            console.log(`🔌 Disconnecting integration ${integrationId} (logged out or no credentials)`);
            integration.status = 'disconnected';
            await storage.updateChatIntegration(integrationId, {
              isConnected: false,
              status: 'disconnected'
            }, organizationId);
          }
        } else if (connection === 'open') {
          console.log(`🟢 WhatsApp connected for integration ${integrationId}`);
          
          integration.status = 'connected';
          integration.qrCode = undefined; // Clear QR code
          
          // Update database
          await storage.updateChatIntegration(integrationId, {
            isConnected: true,
            status: 'connected',
            lastConnectedAt: new Date(),
            qrCode: null,
            qrGeneratedAt: null
          }, organizationId);
          
          console.log(`✅ Integration ${integrationId} is now connected`);
          
          // Start synchronizing existing chats and message history
          this.synchronizeExistingChats(integration).catch(error => {
            console.error(`❌ Error synchronizing chats for integration ${integrationId}:`, error);
          });
        } else if (connection === 'connecting') {
          integration.status = 'connecting';
          console.log(`🔄 Connecting WhatsApp for integration ${integrationId}`);
        }
        
      } catch (error) {
        console.error(`❌ Error handling connection update for integration ${integrationId}:`, error);
        integration.status = 'error';
        await storage.updateChatIntegration(integrationId, {
          status: 'error'
        }, organizationId);
      }
    });

    // Save credentials when updated
    socket.ev.on('creds.update', saveCreds);

    // Handle incoming messages
    socket.ev.on('messages.upsert', async (m) => {
      try {
        const message = m.messages[0];
        if (!message.key.fromMe && m.type === 'notify') {
          await this.handleIncomingMessage(integration, message);
        }
      } catch (error) {
        console.error(`❌ Error handling incoming message for integration ${integrationId}:`, error);
      }
    });

    // Handle message receipt updates
    socket.ev.on('message-receipt.update', async (updates) => {
      try {
        for (const update of updates) {
          await this.handleMessageReceipt(integration, update);
        }
      } catch (error) {
        console.error(`❌ Error handling message receipt for integration ${integrationId}:`, error);
      }
    });
  }

  private async handleIncomingMessage(integration: WhatsAppQRIntegration, message: WAMessage): Promise<void> {
    const { integrationId, organizationId } = integration;
    
    // Skip group messages for now
    if (message.key.remoteJid?.includes('@g.us')) {
      return;
    }

    const contactPhone = message.key.remoteJid?.replace('@s.whatsapp.net', '') || '';
    const contactName = message.pushName || contactPhone;

    // Find or create conversation
    let conversation = await this.findConversationByPhone(integrationId, contactPhone, organizationId);
    
    const isNewConversation = !conversation;
    
    if (!conversation) {
      // Create new conversation
      const newConversation: InsertConversation = {
        integrationId,
        contactName,
        contactPhone,
        externalId: message.key.remoteJid || '',
        platformContactId: contactPhone,
        status: 'active',
        priority: 'normal',
        unreadCount: 1,
        lastMessageAt: new Date(),
        lastMessagePreview: this.getMessagePreview(message)
      };
      
      conversation = await storage.createConversation(newConversation);
      console.log(`📝 Created new conversation ${conversation.id} for ${contactName}`);
    } else {
      // Update existing conversation
      await storage.updateConversation(conversation.id, {
        lastMessageAt: new Date(),
        lastMessagePreview: this.getMessagePreview(message),
        unreadCount: (conversation.unreadCount || 0) + 1
      }, organizationId);
    }
    
    // Ensure conversation exists
    if (!conversation) {
      console.error(`❌ Failed to create or find conversation for integration ${integrationId}`);
      return;
    }

    // Create message record
    const newMessage: InsertMessage = {
      conversationId: conversation.id,
      externalId: message.key.id || '',
      messageType: this.getMessageType(message),
      content: message.message?.conversation || message.message?.extendedTextMessage?.text || '',
      direction: 'inbound',
      status: 'received',
      senderName: contactName,
      senderPhone: contactPhone,
      sentAt: new Date((message.messageTimestamp as number) * 1000),
      metadata: {
        baileys: {
          key: message.key,
          messageTimestamp: message.messageTimestamp,
          pushName: message.pushName
        }
      }
    };

    // Handle media messages
    if (this.hasMedia(message)) {
      try {
        newMessage.messageType = this.getMediaType(message);
        newMessage.content = newMessage.content || `[${newMessage.messageType}]`;
        // TODO: Download and save media files
      } catch (error) {
        console.error('Error handling media:', error);
      }
    }

    const savedMessage = await storage.createMessage(newMessage);
    console.log(`💬 Stored incoming message from ${contactName}: ${this.getMessagePreview(message)}`);
    
    // Notify via WebSocket
    // Note: organizationId is the userId of the organization owner (from users table)
    try {
      // Notify new message to organization owner (userId = organizationId)
      websocketService.notifyNewMessage(organizationId, {
        ...savedMessage,
        conversation: {
          id: conversation.id,
          contactName: conversation.contactName,
          contactPhone: conversation.contactPhone
        }
      });
      
      // If it's a new conversation, also notify about it
      if (isNewConversation) {
        websocketService.notifyNewConversation(organizationId, conversation);
      } else {
        // Update conversation in UI
        websocketService.notifyConversationUpdate(organizationId, conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: this.getMessagePreview(message),
          unreadCount: (conversation.unreadCount || 0) + 1
        });
      }
    } catch (wsError) {
      console.error('❌ Error sending WebSocket notification:', wsError);
    }
  }

  private async handleMessageReceipt(integration: WhatsAppQRIntegration, update: any): Promise<void> {
    // Handle read receipts, delivery confirmations, etc.
    try {
      const status = update.receipt?.readTimestamp ? 'read' : 'delivered';
      
      // Find message by key and update status
      const existingMessage = await storage.getMessageByExternalId(update.key.id, integration.organizationId);
      if (existingMessage) {
        const updateData: any = { status };
        if (update.receipt?.readTimestamp) updateData.readAt = new Date(update.receipt.readTimestamp * 1000);
        
        await storage.updateMessage(existingMessage.id, updateData, integration.organizationId);
        console.log(`✅ Updated message ${existingMessage.id} status to: ${status}`);
        
        // Notify via WebSocket
        try {
          websocketService.notifyMessageStatus(integration.organizationId, existingMessage.id, status);
        } catch (wsError) {
          console.error('❌ Error sending WebSocket status notification:', wsError);
        }
      }
    } catch (error) {
      console.error('❌ Error updating message receipt:', error);
    }
  }

  private getMessageType(message: WAMessage): string {
    if (message.message?.imageMessage) return 'image';
    if (message.message?.videoMessage) return 'video';
    if (message.message?.audioMessage) return 'audio';
    if (message.message?.documentMessage) return 'document';
    if (message.message?.locationMessage) return 'location';
    if (message.message?.contactMessage) return 'contact';
    return 'text';
  }

  private getMediaType(message: WAMessage): string {
    if (message.message?.imageMessage) return 'image';
    if (message.message?.videoMessage) return 'video';
    if (message.message?.audioMessage) return 'audio';
    if (message.message?.documentMessage) return 'document';
    return 'media';
  }

  private hasMedia(message: WAMessage): boolean {
    return !!(
      message.message?.imageMessage ||
      message.message?.videoMessage ||
      message.message?.audioMessage ||
      message.message?.documentMessage
    );
  }

  private getMessagePreview(message: WAMessage): string {
    const text = message.message?.conversation || message.message?.extendedTextMessage?.text;
    if (text) return text.substring(0, 100);
    if (this.hasMedia(message)) return `[${this.getMessageType(message)}]`;
    if (message.message?.locationMessage) return '[Location]';
    return '[Message]';
  }

  private async findConversationByPhone(integrationId: number, phone: string, organizationId: number) {
    const conversations = await storage.getConversations(organizationId, integrationId);
    return conversations.find(conv => conv.contactPhone === phone || conv.platformContactId === phone);
  }

  // Send message
  async sendMessage(integrationId: number, to: string, content: string, organizationId: number): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const integration = this.integrations.get(integrationId);
    
    if (!integration || !integration.socket) {
      return { success: false, error: 'Integration not found or not initialized' };
    }
    
    if (integration.status !== 'connected') {
      return { success: false, error: `WhatsApp not connected. Status: ${integration.status}` };
    }

    try {
      // Format phone number for WhatsApp
      const phoneNumber = to.includes('@s.whatsapp.net') ? to : `${to.replace(/\D/g, '')}@s.whatsapp.net`;
      
      // Send message via Baileys
      const sentMessage = await integration.socket.sendMessage(phoneNumber, { text: content });
      
      // Find or create conversation
      const contactPhone = phoneNumber.replace('@s.whatsapp.net', '');
      let conversation = await this.findConversationByPhone(integrationId, contactPhone, organizationId);
      
      if (!conversation) {
        // Create new conversation for outbound message
        const newConversation: InsertConversation = {
          integrationId,
          contactPhone,
          externalId: phoneNumber,
          platformContactId: contactPhone,
          status: 'active',
          priority: 'normal',
          unreadCount: 0,
          lastMessageAt: new Date(),
          lastMessagePreview: content.substring(0, 100)
        };
        
        conversation = await storage.createConversation(newConversation);
      } else {
        // Update existing conversation
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: content.substring(0, 100)
        }, organizationId);
      }
      
      // Ensure conversation exists
      if (!conversation) {
        console.error(`❌ Failed to create or find conversation for outbound message`);
        return { success: false, error: 'Failed to create conversation' };
      }

      // Store sent message
      const newMessage: InsertMessage = {
        conversationId: conversation.id,
        externalId: sentMessage?.key?.id || '',
        messageType: 'text',
        content,
        direction: 'outbound',
        status: 'sent',
        sentAt: new Date(),
        metadata: {
          baileys: {
            key: sentMessage?.key,
            messageTimestamp: sentMessage?.messageTimestamp
          }
        }
      };

      const savedMessage = await storage.createMessage(newMessage);
      
      console.log(`📤 Sent message to ${contactPhone}: ${content.substring(0, 50)}...`);
      
      // Notify via WebSocket
      try {
        websocketService.notifyNewMessage(organizationId, {
          ...savedMessage,
          conversation: {
            id: conversation.id,
            contactName: conversation.contactName,
            contactPhone: conversation.contactPhone
          }
        });
        
        websocketService.notifyConversationUpdate(organizationId, conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: content.substring(0, 100)
        });
      } catch (wsError) {
        console.error('❌ Error sending WebSocket notification:', wsError);
      }
      
      return { 
        success: true, 
        messageId: sentMessage?.key?.id || '' 
      };
      
    } catch (error) {
      console.error(`❌ Error sending message via integration ${integrationId}:`, error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  // Get QR code
  getQRCode(integrationId: number): string | null {
    const integration = this.integrations.get(integrationId);
    return integration?.qrCode || null;
  }

  // Get integration status
  getStatus(integrationId: number): string {
    const integration = this.integrations.get(integrationId);
    return integration?.status || 'not_found';
  }

  // Destroy integration
  async destroyIntegration(integrationId: number): Promise<void> {
    const integration = this.integrations.get(integrationId);
    
    if (integration) {
      try {
        if (integration.socket) {
          integration.socket.end(undefined);
          console.log(`🗑️ Destroyed Baileys socket for integration ${integrationId}`);
        }
      } catch (error) {
        console.error(`❌ Error destroying integration ${integrationId}:`, error);
      }
      
      this.integrations.delete(integrationId);
    }
  }

  // Get all active integrations
  getActiveIntegrations(): number[] {
    return Array.from(this.integrations.keys());
  }

  // Check if integration is ready to send messages
  isReady(integrationId: number): boolean {
    const integration = this.integrations.get(integrationId);
    return integration?.status === 'connected' && !!integration.socket;
  }

  // Synchronize existing chats and message history
  private async synchronizeExistingChats(integration: WhatsAppQRIntegration): Promise<void> {
    const { socket, integrationId, organizationId } = integration;
    if (!socket) return;

    console.log(`🔄 Starting chat synchronization for integration ${integrationId}`);
    
    try {
      // Get all existing chats from WhatsApp using Baileys API
      // Note: Baileys doesn't have getChats(), we need to use store or alternative approach
      console.log(`📋 Starting chat synchronization...`);
      
      // For now, we'll implement basic synchronization and expand later
      // This is a placeholder that will be enhanced with proper Baileys chat fetching
      console.log(`ℹ️ Chat synchronization feature is being prepared...`);
      
      let processedChats = 0;
      let totalMessages = 0;
      
      // Temporary implementation - will be enhanced
      const chats: any[] = [];
      
      // Process existing implementation (will be enhanced)
      const batchSize = 5;
      for (let i = 0; i < chats.length; i += batchSize) {
        const chatBatch = chats.slice(i, i + batchSize);
        
        await Promise.all(chatBatch.map(async (chat: any) => {
          try {
            await this.synchronizeChat(integration, chat);
            processedChats++;
            
            // Update progress in database
            await storage.updateChatIntegration(integrationId, {
              metadata: JSON.stringify({
                syncProgress: {
                  totalChats: chats.length,
                  processedChats,
                  totalMessages,
                  status: 'syncing',
                  lastSyncAt: new Date()
                }
              })
            }, organizationId);
            
            console.log(`✅ Synchronized chat ${processedChats}/${chats.length}: ${chat.name || 'Unknown'}`);
          } catch (error) {
            console.error(`❌ Error synchronizing chat ${chat.id}:`, error);
          }
        }));

        // Small delay between batches to prevent rate limiting
        if (i + batchSize < chats.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      // Mark synchronization as complete
      await storage.updateChatIntegration(integrationId, {
        metadata: JSON.stringify({
          syncProgress: {
            totalChats: chats.length,
            processedChats,
            totalMessages,
            status: 'completed',
            completedAt: new Date()
          }
        })
      }, organizationId);

      console.log(`🎉 Chat synchronization completed for integration ${integrationId}. Processed ${processedChats} chats with ${totalMessages} messages`);
      
    } catch (error) {
      console.error(`❌ Error during chat synchronization for integration ${integrationId}:`, error);
      
      // Mark synchronization as failed
      await storage.updateChatIntegration(integrationId, {
        metadata: JSON.stringify({
          syncProgress: {
            status: 'failed',
            error: error instanceof Error ? error.message : 'Unknown error',
            failedAt: new Date()
          }
        })
      }, organizationId);
    }
  }

  // Synchronize individual chat and its message history
  private async synchronizeChat(integration: WhatsAppQRIntegration, chat: any): Promise<void> {
    const { socket, integrationId, organizationId } = integration;
    if (!socket) return;

    // Skip group chats for now (can be enabled later)
    if (chat.id.includes('@g.us')) {
      return;
    }

    const contactPhone = chat.id.replace('@s.whatsapp.net', '');
    const contactName = chat.name || chat.pushName || contactPhone;

    // Check if conversation already exists
    let conversation = await this.findConversationByPhone(integrationId, contactPhone, organizationId);
    
    if (!conversation) {
      // Create new conversation
      const newConversation: InsertConversation = {
        integrationId,
        contactName,
        contactPhone,
        externalId: chat.id,
        platformContactId: contactPhone,
        status: 'active',
        priority: 'normal',
        unreadCount: chat.unreadCount || 0,
        lastMessageAt: new Date(chat.conversationTimestamp * 1000) || new Date(),
        lastMessagePreview: ''
      };
      
      conversation = await storage.createConversation(newConversation);
      console.log(`📝 Created conversation for ${contactName}`);
    }

    // Fetch recent message history (placeholder - will be enhanced with proper Baileys API)
    try {
      // Note: Baileys requires different approach for message history
      // This will be implemented with proper Baileys methods
      console.log(`📨 Preparing to fetch messages for ${contactName}`);
      
      const messagesToProcess: any[] = []; // Placeholder - will be enhanced
      
      for (const message of messagesToProcess) {
        try {
          // Check if message already exists
          const existingMessage = await storage.getMessageByExternalId(message.key.id || '', organizationId);
          if (existingMessage) {
            continue; // Skip if already exists
          }

          // Create message record
          const messageDirection = message.key.fromMe ? 'outbound' : 'inbound';
          const messageContent = message.message?.conversation || 
                               message.message?.extendedTextMessage?.text || 
                               (this.hasMedia(message) ? `[${this.getMessageType(message)}]` : '[Message]');

          const newMessage: InsertMessage = {
            conversationId: conversation.id,
            externalId: message.key.id || '',
            messageType: this.getMessageType(message),
            content: messageContent,
            direction: messageDirection,
            status: 'received',
            senderName: messageDirection === 'outbound' ? 'You' : contactName,
            senderPhone: messageDirection === 'outbound' ? '' : contactPhone,
            sentAt: new Date((message.messageTimestamp as number) * 1000),
            metadata: {
              baileys: {
                key: message.key,
                messageTimestamp: message.messageTimestamp,
                fromSync: true
              }
            }
          };

          await storage.createMessage(newMessage);

        } catch (messageError) {
          console.error(`❌ Error processing message:`, messageError);
        }
      }

      // Update conversation with latest message info
      if (messagesToProcess.length > 0) {
        const latestMessage = messagesToProcess[messagesToProcess.length - 1];
        const latestContent = latestMessage.message?.conversation || 
                             latestMessage.message?.extendedTextMessage?.text || 
                             '[Media]';
        
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date((latestMessage.messageTimestamp as number) * 1000),
          lastMessagePreview: latestContent.substring(0, 100)
        }, organizationId);
      }

    } catch (error) {
      console.error(`❌ Error fetching message history for ${contactName}:`, error);
    }
  }
}

export const whatsappQRService = new WhatsAppQRService();
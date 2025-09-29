import pkg from 'whatsapp-web.js';
const { Client, LocalAuth, MessageMedia } = pkg;
import type { Message as WAMessage } from 'whatsapp-web.js';
import QRCode from 'qrcode';
import { storage } from '../storage';
import { InsertConversation, InsertMessage } from '@shared/schema';

interface WhatsAppQRIntegration {
  integrationId: number;
  client: Client;
  qrCode?: string;
  status: 'disconnected' | 'qr_required' | 'connecting' | 'connected' | 'error';
  organizationId: number;
}

class WhatsAppQRService {
  private integrations = new Map<number, WhatsAppQRIntegration>();
  
  async createIntegration(params: {
    integrationId: number;
    organizationId: number;
    sessionPath?: string;
  }): Promise<void> {
    const { integrationId, organizationId, sessionPath } = params;
    
    // Clean up existing integration if exists
    await this.destroyIntegration(integrationId);
    
    // Create WhatsApp client with session persistence
    const client = new Client({
      authStrategy: new LocalAuth({
        clientId: `whatsapp_qr_${integrationId}`,
        dataPath: sessionPath || `./uploads/whatsapp/sessions/session_${integrationId}`
      }),
      puppeteer: {
        headless: true,
        executablePath: '/usr/bin/chromium-browser', // Use system Chromium
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-ipc-flooding-protection'
        ]
      }
    });

    const integration: WhatsAppQRIntegration = {
      integrationId,
      client,
      status: 'disconnected',
      organizationId
    };

    // Set up event handlers
    this.setupEventHandlers(integration);
    
    // Store integration
    this.integrations.set(integrationId, integration);
    
    // Initialize client with error handling
    try {
      await client.initialize();
    } catch (error) {
      console.error(`❌ Failed to initialize WhatsApp client for integration ${integrationId}:`, error);
      integration.status = 'error';
      
      // Update database with error status
      await storage.updateChatIntegration(integrationId, {
        status: 'error'
      }, organizationId);
      
      // Remove failed integration
      this.integrations.delete(integrationId);
      
      throw new Error(`Failed to initialize WhatsApp client: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private setupEventHandlers(integration: WhatsAppQRIntegration): void {
    const { client, integrationId, organizationId } = integration;

    // QR Code generation
    client.on('qr', async (qr) => {
      try {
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
      } catch (error) {
        console.error(`❌ Error handling QR for integration ${integrationId}:`, error);
        integration.status = 'error';
        await storage.updateChatIntegration(integrationId, {
          status: 'error'
        }, organizationId);
      }
    });

    // Client ready (authenticated)
    client.on('ready', async () => {
      try {
        console.log(`🟢 WhatsApp QR client ready for integration ${integrationId}`);
        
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
      } catch (error) {
        console.error(`❌ Error handling ready event for integration ${integrationId}:`, error);
      }
    });

    // Authentication failure
    client.on('auth_failure', async (msg) => {
      console.error(`🔴 Authentication failed for integration ${integrationId}:`, msg);
      
      integration.status = 'error';
      
      await storage.updateChatIntegration(integrationId, {
        isConnected: false,
        status: 'error'
      }, organizationId);
    });

    // Client disconnected
    client.on('disconnected', async (reason) => {
      console.log(`📱 WhatsApp client disconnected for integration ${integrationId}:`, reason);
      
      integration.status = 'disconnected';
      
      await storage.updateChatIntegration(integrationId, {
        isConnected: false,
        status: 'disconnected'
      }, organizationId);
    });

    // Incoming messages
    client.on('message', async (message: WAMessage) => {
      try {
        await this.handleIncomingMessage(integration, message);
      } catch (error) {
        console.error(`❌ Error handling incoming message for integration ${integrationId}:`, error);
      }
    });

    // Message sent acknowledgment
    client.on('message_ack', async (message: WAMessage, ack) => {
      try {
        await this.handleMessageAck(integration, message, ack);
      } catch (error) {
        console.error(`❌ Error handling message ack for integration ${integrationId}:`, error);
      }
    });
  }

  private async handleIncomingMessage(integration: WhatsAppQRIntegration, message: WAMessage): Promise<void> {
    const { integrationId, organizationId } = integration;
    
    // Skip group messages for now
    if (message.from.includes('@g.us')) {
      return;
    }

    const contactPhone = message.from.replace('@c.us', '');
    const contact = await message.getContact();
    const contactName = contact.pushname || contact.formattedName || contactPhone;

    // Find or create conversation
    let conversation = await this.findConversationByPhone(integrationId, contactPhone, organizationId);
    
    if (!conversation) {
      // Create new conversation
      const newConversation: InsertConversation = {
        integrationId,
        contactName,
        contactPhone,
        externalId: message.from,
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

    // Create message record
    const newMessage: InsertMessage = {
      conversationId: conversation.id,
      externalId: message.id._serialized,
      messageType: this.getMessageType(message),
      content: message.body || '',
      direction: 'inbound',
      status: 'received',
      senderName: contactName,
      senderPhone: contactPhone,
      sentAt: new Date(message.timestamp * 1000),
      metadata: {
        whatsapp: {
          id: message.id,
          from: message.from,
          to: message.to,
          type: message.type,
          hasMedia: message.hasMedia
        }
      }
    };

    // Handle media messages
    if (message.hasMedia) {
      try {
        const media = await message.downloadMedia();
        if (media) {
          newMessage.mediaMimeType = media.mimetype;
          newMessage.mediaSize = media.data.length;
          // TODO: Save media file and set mediaUrl
          newMessage.content = newMessage.content || `[${media.mimetype.split('/')[0]}]`;
        }
      } catch (error) {
        console.error('Error downloading media:', error);
      }
    }

    await storage.createMessage(newMessage);
    console.log(`💬 Stored incoming message from ${contactName}: ${this.getMessagePreview(message)}`);
  }

  private async handleMessageAck(integration: WhatsAppQRIntegration, message: WAMessage, ack: number): Promise<void> {
    // Update message status based on ack
    // ack: 1 = sent, 2 = received, 3 = read
    const status = ack === 1 ? 'sent' : ack === 2 ? 'delivered' : ack === 3 ? 'read' : 'sent';
    
    try {
      // Find message by external ID and update status
      const existingMessage = await storage.getMessageByExternalId(message.id._serialized, integration.organizationId);
      if (existingMessage) {
        const updateData: any = { status };
        if (ack === 2) updateData.deliveredAt = new Date();
        if (ack === 3) updateData.readAt = new Date();
        
        await storage.updateMessage(existingMessage.id, updateData, integration.organizationId);
        console.log(`✅ Updated message ${existingMessage.id} status to: ${status}`);
      } else {
        console.warn(`⚠️ Message not found for external ID: ${message.id._serialized}`);
      }
    } catch (error) {
      console.error('❌ Error updating message ack:', error);
    }
  }

  private getMessageType(message: WAMessage): string {
    if (message.hasMedia) {
      const type = message.type;
      if (type === 'image') return 'image';
      if (type === 'video') return 'video';
      if (type === 'audio' || type === 'ptt') return 'audio';
      if (type === 'document') return 'document';
      return 'media';
    }
    if (message.location) return 'location';
    return 'text';
  }

  private getMessagePreview(message: WAMessage): string {
    if (message.body) return message.body.substring(0, 100);
    if (message.hasMedia) return `[${this.getMessageType(message)}]`;
    if (message.location) return '[Location]';
    return '[Message]';
  }

  private async findConversationByPhone(integrationId: number, phone: string, organizationId: number) {
    const conversations = await storage.getConversations(organizationId, integrationId);
    return conversations.find(conv => conv.contactPhone === phone || conv.platformContactId === phone);
  }

  // Send message
  async sendMessage(integrationId: number, to: string, content: string, organizationId: number): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const integration = this.integrations.get(integrationId);
    
    if (!integration) {
      return { success: false, error: 'Integration not found' };
    }
    
    if (integration.status !== 'connected') {
      return { success: false, error: `WhatsApp not connected. Status: ${integration.status}` };
    }

    try {
      // Format phone number for WhatsApp
      const phoneNumber = to.includes('@c.us') ? to : `${to.replace(/\D/g, '')}@c.us`;
      
      // Send message via WhatsApp
      const sentMessage = await integration.client.sendMessage(phoneNumber, content);
      
      // Find or create conversation
      const contactPhone = phoneNumber.replace('@c.us', '');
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

      // Store sent message
      const newMessage: InsertMessage = {
        conversationId: conversation.id,
        externalId: sentMessage.id._serialized,
        messageType: 'text',
        content,
        direction: 'outbound',
        status: 'sent',
        sentAt: new Date(),
        metadata: {
          whatsapp: {
            id: sentMessage.id,
            to: sentMessage.to,
            type: sentMessage.type
          }
        }
      };

      await storage.createMessage(newMessage);
      
      console.log(`📤 Sent message to ${contactPhone}: ${content.substring(0, 50)}...`);
      
      return { 
        success: true, 
        messageId: sentMessage.id._serialized 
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
        await integration.client.destroy();
        console.log(`🗑️ Destroyed WhatsApp client for integration ${integrationId}`);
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
    return integration?.status === 'connected';
  }
}

export const whatsappQRService = new WhatsAppQRService();
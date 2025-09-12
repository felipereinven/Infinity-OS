// WhatsApp Web Service - Currently disabled due to import issues
// TODO: Fix whatsapp-web.js import compatibility
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';

interface WhatsAppWebSession {
  client: any;
  isReady: boolean;
  qrCode?: string;
  status: 'initializing' | 'qr_ready' | 'authenticating' | 'ready' | 'disconnected';
  integrationId: number;
  agencyUserId: number;
}

class WhatsAppWebService {
  private sessions: Map<number, WhatsAppWebSession> = new Map();
  private sessionDir = path.join(process.cwd(), '.wwebjs_auth');

  constructor() {
    // Ensure session directory exists
    if (!fs.existsSync(this.sessionDir)) {
      fs.mkdirSync(this.sessionDir, { recursive: true });
    }
  }

  async initializeSession(integrationId: number, agencyUserId: number): Promise<string> {
    // WhatsApp Web Service temporarily disabled - return error
    console.warn('WhatsApp Web service is temporarily disabled due to library import issues');
    throw new Error('WhatsApp Web is temporarily unavailable. Please use the Cloud API instead.');
  }

  private setupMessageHandlers(session: WhatsAppWebSession) {
    // WhatsApp Web Service temporarily disabled
    console.log('WhatsApp Web message handlers disabled');
  }

  private async processIncomingMessage(message: any, integrationId: number, agencyUserId: number) {
    // Import storage dynamically to avoid circular dependency
    const { storage } = await import('../storage');

    try {
      const contact = await message.getContact();
      const chat = await message.getChat();
      
      const waContactId = contact.id.user;
      const customerName = contact.pushname || contact.name || waContactId;
      const waMessageId = message.id.id;

      // Find or create conversation
      let conversations = await storage.getConversations(agencyUserId);
      let conversation = conversations.find(c => 
        c.integrationId === integrationId && 
        c.waContactId === waContactId
      );

      if (!conversation) {
        // Create new conversation
        const conversationData = {
          platformId: 1, // WhatsApp platform ID
          integrationId: integrationId,
          externalId: waContactId,
          waContactId: waContactId,
          customerName: customerName,
          customerPhone: waContactId,
          assignedUserId: agencyUserId,
          status: 'open' as const,
          priority: 'normal' as const,
          lastMessageAt: new Date(),
          lastMessagePreview: message.body?.substring(0, 100) || '[Media]',
          unreadCount: 1
        };

        conversation = await storage.createConversation(conversationData);
      } else {
        // Update existing conversation
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: message.body?.substring(0, 100) || '[Media]',
          unreadCount: (conversation.unreadCount || 0) + 1
        });
      }

      // Create message record
      await storage.createMessage({
        conversationId: conversation.id,
        integrationId: integrationId,
        waMessageId: waMessageId,
        type: message.type || 'text',
        content: message.body || '',
        isFromCustomer: true,
        senderName: customerName,
        senderPhone: waContactId,
        messageData: {
          messageType: message.type,
          hasMedia: message.hasMedia,
          isForwarded: message.isForwarded,
          isStatus: message.isStatus,
          timestamp: message.timestamp
        }
      });

      console.log('WhatsApp Web message processed successfully', {
        integrationId,
        messageType: message.type,
        customerName: customerName
      });

    } catch (error) {
      console.error('Error processing WhatsApp Web message:', error);
    }
  }

  private async processOutgoingMessage(message: any, integrationId: number, agencyUserId: number) {
    // Import storage dynamically to avoid circular dependency
    const { storage } = await import('../storage');

    try {
      const contact = await message.getContact();
      const waContactId = contact.id.user;

      // Find conversation
      const conversations = await storage.getConversations(agencyUserId);
      const conversation = conversations.find(c => 
        c.integrationId === integrationId && 
        c.waContactId === waContactId
      );

      if (conversation) {
        // Create outbound message record
        await storage.createMessage({
          conversationId: conversation.id,
          integrationId: integrationId,
          waMessageId: message.id.id,
          type: message.type || 'text',
          content: message.body || '',
          isFromCustomer: false,
          senderName: 'Assistant',
          messageData: {
            messageType: message.type,
            hasMedia: message.hasMedia,
            isForwarded: message.isForwarded,
            timestamp: message.timestamp
          }
        });

        // Update conversation
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: message.body?.substring(0, 100) || '[Media]'
        });
      }
    } catch (error) {
      console.error('Error processing outgoing WhatsApp Web message:', error);
    }
  }

  async sendMessage(integrationId: number, to: string, message: string): Promise<boolean> {
    console.warn('WhatsApp Web service is temporarily disabled. Use Cloud API instead.');
    throw new Error('WhatsApp Web is temporarily unavailable. Please use the Cloud API instead.');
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
    // WhatsApp Web Service temporarily disabled
    console.log('WhatsApp Web disconnect called but service is disabled');
    this.cleanup(integrationId);
  }

  private cleanup(integrationId: number): void {
    this.sessions.delete(integrationId);
    
    // Clean up session files
    const sessionPath = path.join(this.sessionDir, `session-integration_${integrationId}`);
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true });
    }
  }

  // Get all active sessions for monitoring
  getActiveSessions(): Array<{ integrationId: number; status: string; agencyUserId: number }> {
    return Array.from(this.sessions.entries()).map(([integrationId, session]) => ({
      integrationId,
      status: session.status,
      agencyUserId: session.agencyUserId
    }));
  }
}

export const whatsappWebService = new WhatsAppWebService();
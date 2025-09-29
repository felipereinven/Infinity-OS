import { storage } from '../storage.js';

interface WhatsAppBusinessConfig {
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string;
  webhookVerifyToken: string;
}

interface WhatsAppBusinessIntegration {
  integrationId: number;
  organizationId: number;
  config: WhatsAppBusinessConfig;
  status: 'disconnected' | 'connected' | 'error' | 'setup_required';
}

interface WhatsAppBusinessMessage {
  messaging_product: "whatsapp";
  to: string;
  type: "text";
  text: {
    body: string;
  };
}

interface WebhookMessage {
  from: string;
  id: string;
  timestamp: string;
  text?: {
    body: string;
  };
  type: string;
}

class WhatsAppBusinessService {
  private integrations = new Map<number, WhatsAppBusinessIntegration>();
  private readonly API_BASE_URL = 'https://graph.facebook.com/v21.0';
  private initialized = false;

  async initializeService(): Promise<void> {
    if (this.initialized) return;
    
    try {
      console.log('🏢 Initializing WhatsApp Business Service - loading integrations from database');
      
      // Load all WhatsApp Business integrations from database  
      const connectedIntegrations = await storage.getAllChatIntegrationsForInit();
      
      for (const dbIntegration of connectedIntegrations) {
        if (dbIntegration.isConnected && dbIntegration.accessToken && 
            dbIntegration.webhookUrl && dbIntegration.webhookSecret) {
          
          // Extract config from database fields and metadata
          const config: WhatsAppBusinessConfig = {
            accessToken: dbIntegration.accessToken,
            phoneNumberId: (dbIntegration.metadata as any)?.phoneNumberId || '',
            businessAccountId: (dbIntegration.metadata as any)?.businessAccountId || '',
            webhookVerifyToken: dbIntegration.webhookSecret
          };

          const integration: WhatsAppBusinessIntegration = {
            integrationId: dbIntegration.id,
            organizationId: dbIntegration.organizationId,
            config,
            status: 'connected'
          };

          this.integrations.set(dbIntegration.id, integration);
          console.log(`✅ Restored WhatsApp Business integration ${dbIntegration.id} for org ${dbIntegration.organizationId}`);
        }
      }
      
      this.initialized = true;
      console.log(`🎯 WhatsApp Business Service initialized with ${this.integrations.size} integrations`);
    } catch (error) {
      console.error('❌ Error initializing WhatsApp Business Service:', error);
      this.initialized = true; // Set to true anyway to prevent infinite retry
    }
  }

  async createIntegration(params: {
    integrationId: number;
    organizationId: number;
    accessToken: string;
    phoneNumberId: string;
    businessAccountId: string;
    webhookVerifyToken: string;
  }): Promise<void> {
    // Ensure service is initialized
    await this.initializeService();
    const { integrationId, organizationId, accessToken, phoneNumberId, businessAccountId, webhookVerifyToken } = params;
    
    console.log(`🏢 Setting up WhatsApp Business integration ${integrationId}`);

    // Clean up existing integration if exists
    await this.destroyIntegration(integrationId);

    const config: WhatsAppBusinessConfig = {
      accessToken,
      phoneNumberId,
      businessAccountId,
      webhookVerifyToken
    };

    const integration: WhatsAppBusinessIntegration = {
      integrationId,
      organizationId,
      config,
      status: 'setup_required'
    };

    // Store integration
    this.integrations.set(integrationId, integration);

    try {
      // Test the configuration by getting phone number info
      await this.testConnection(integration);
      
      integration.status = 'connected';
      
      // Update database
      await storage.updateChatIntegration(integrationId, {
        isConnected: true,
        status: 'connected',
        accessToken: accessToken,
        webhookUrl: `${process.env.BASE_URL || 'http://localhost:5000'}/api/messaging/whatsapp-business/${integrationId}/webhook`,
        webhookSecret: webhookVerifyToken,
        metadata: {
          phoneNumberId,
          businessAccountId
        }
      }, organizationId);
      
      console.log(`✅ WhatsApp Business integration ${integrationId} connected successfully`);
    } catch (error) {
      console.error(`❌ Error setting up WhatsApp Business integration ${integrationId}:`, error);
      integration.status = 'error';
      
      await storage.updateChatIntegration(integrationId, {
        isConnected: false,
        status: 'error'
      }, organizationId);
      
      throw error;
    }
  }

  private async testConnection(integration: WhatsAppBusinessIntegration): Promise<void> {
    const { config } = integration;
    
    try {
      const response = await fetch(`${this.API_BASE_URL}/${config.phoneNumberId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`WhatsApp Business API test failed: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      console.log(`📞 Phone number verified: ${data.display_phone_number}`);
    } catch (error) {
      console.error('WhatsApp Business API connection test failed:', error);
      throw error;
    }
  }

  async sendMessage(integrationId: number, to: string, message: string): Promise<string> {
    // Ensure service is initialized
    await this.initializeService();
    
    const integration = this.integrations.get(integrationId);
    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    if (integration.status !== 'connected') {
      throw new Error(`Integration ${integrationId} is not connected`);
    }

    // Format phone number for WhatsApp Business API
    const formattedTo = this.formatPhoneNumber(to);

    // Find or create conversation for this contact
    let conversation = await storage.getConversationByExternalId(formattedTo, integrationId, integration.organizationId);
    
    if (!conversation) {
      // Create new conversation
      conversation = await storage.createConversation({
        integrationId: integrationId,
        contactName: formattedTo,
        contactPhone: formattedTo,
        externalId: formattedTo,
        platformContactId: formattedTo,
        status: 'open',
        priority: 'normal',
        lastMessageAt: new Date(),
        lastMessagePreview: message.substring(0, 100),
        unreadCount: 0
      });
      
      console.log(`📝 Created new conversation ${conversation.id} for outbound message to ${formattedTo}`);
    }

    const messagePayload: WhatsAppBusinessMessage = {
      messaging_product: "whatsapp",
      to: formattedTo,
      type: "text",
      text: {
        body: message
      }
    };

    try {
      console.log(`📤 Sending WhatsApp Business message to ${formattedTo}`);
      
      const response = await fetch(`${this.API_BASE_URL}/${integration.config.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${integration.config.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(messagePayload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`WhatsApp Business API error: ${errorData.error?.message || response.statusText}`);
      }

      const result = await response.json();
      const messageId = result.messages[0].id;

      console.log(`✅ WhatsApp Business message sent successfully: ${messageId}`);

      // Store message in database with correct conversation ID
      await storage.createMessage({
        conversationId: conversation.id,
        content: message,
        messageType: 'text',
        direction: 'outbound',
        sentAt: new Date(),
        externalId: messageId,
        status: 'sent',
        metadata: {
          source: 'whatsapp_business',
          phoneNumber: formattedTo,
          platformMessageId: messageId
        }
      });

      // Update conversation last message info
      await storage.updateConversation(conversation.id, {
        lastMessageAt: new Date(),
        lastMessagePreview: message.substring(0, 100)
      }, integration.organizationId);

      return messageId;
    } catch (error) {
      console.error(`❌ Error sending WhatsApp Business message:`, error);
      
      // Store failed message with correct conversation ID
      await storage.createMessage({
        conversationId: conversation.id,
        content: message,
        messageType: 'text',
        direction: 'outbound',
        sentAt: new Date(),
        externalId: `failed_${Date.now()}`,
        status: 'failed',
        metadata: {
          source: 'whatsapp_business',
          phoneNumber: formattedTo,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      });

      throw error;
    }
  }

  async handleWebhook(body: any, integrationId: number): Promise<void> {
    try {
      // Ensure service is initialized
      await this.initializeService();
      
      console.log(`📥 Processing WhatsApp Business webhook for integration ${integrationId}`);

      if (body.entry && body.entry.length > 0) {
        for (const entry of body.entry) {
          if (entry.changes && entry.changes.length > 0) {
            for (const change of entry.changes) {
              if (change.value.messages && change.value.messages.length > 0) {
                for (const message of change.value.messages) {
                  await this.processIncomingMessage(message, integrationId);
                }
              }

              // Handle message status updates (delivered, read, etc.)
              if (change.value.statuses && change.value.statuses.length > 0) {
                for (const status of change.value.statuses) {
                  await this.processMessageStatus(status, integrationId);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error processing WhatsApp Business webhook:', error);
      throw error;
    }
  }

  private async processIncomingMessage(webhookMessage: WebhookMessage, integrationId: number): Promise<void> {
    try {
      const integration = this.integrations.get(integrationId);
      if (!integration) {
        console.warn(`Integration ${integrationId} not found for incoming message`);
        return;
      }

      const fromPhone = webhookMessage.from;
      const messageContent = webhookMessage.text?.body || '';
      const externalId = webhookMessage.id;

      console.log(`📨 Incoming WhatsApp Business message from ${fromPhone}: ${messageContent}`);

      // Find or create conversation
      let conversation = await storage.getConversationByExternalId(fromPhone, integrationId, integration.organizationId);
      
      if (!conversation) {
        // Create new conversation
        conversation = await storage.createConversation({
          integrationId: integrationId,
          contactName: fromPhone,
          contactPhone: fromPhone,
          externalId: fromPhone,
          platformContactId: fromPhone,
          status: 'open',
          priority: 'normal',
          lastMessageAt: new Date(),
          lastMessagePreview: messageContent.substring(0, 100),
          unreadCount: 1
        });
        
        console.log(`📝 Created new conversation ${conversation.id} for ${fromPhone}`);
      } else {
        // Update existing conversation
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(),
          lastMessagePreview: messageContent.substring(0, 100),
          unreadCount: (conversation.unreadCount || 0) + 1
        }, integration.organizationId);
        
        console.log(`📝 Updated conversation ${conversation.id} for ${fromPhone}`);
      }

      // Create message record
      await storage.createMessage({
        conversationId: conversation.id,
        content: messageContent,
        messageType: 'text',
        direction: 'inbound',
        sentAt: new Date(),
        externalId: externalId,
        status: 'received',
        metadata: {
          source: 'whatsapp_business',
          phoneNumber: fromPhone,
          timestamp: webhookMessage.timestamp,
          platformMessageId: externalId
        }
      });

      console.log(`💾 Stored incoming message from ${fromPhone}`);
    } catch (error) {
      console.error('Error processing incoming WhatsApp Business message:', error);
      throw error;
    }
  }

  private async processMessageStatus(status: any, integrationId: number): Promise<void> {
    try {
      const integration = this.integrations.get(integrationId);
      if (!integration) {
        console.warn(`Integration ${integrationId} not found for status update`);
        return;
      }

      const messageId = status.id;
      const newStatus = status.status; // sent, delivered, read, failed
      
      console.log(`📊 Message ${messageId} status update: ${newStatus}`);

      // Update message status in database
      const message = await storage.getMessageByExternalId(messageId, integrationId);
      if (message) {
        const updatedMetadata = message.metadata as any || {};
        updatedMetadata.lastStatusUpdate = new Date().toISOString();
        updatedMetadata.statusTimestamp = status.timestamp;

        await storage.updateMessage(message.id, {
          status: newStatus,
          metadata: updatedMetadata
        }, integration.organizationId);
        
        console.log(`✅ Updated message ${messageId} status to ${newStatus}`);
      }
    } catch (error) {
      console.error('Error processing message status:', error);
    }
  }

  private formatPhoneNumber(phone: string): string {
    // Remove all non-numeric characters
    let cleaned = phone.replace(/\D/g, '');
    
    // If it doesn't start with country code, assume it needs one
    // This is a simple implementation - in production you'd want more sophisticated logic
    if (!cleaned.startsWith('1') && !cleaned.startsWith('2') && !cleaned.startsWith('3') && 
        !cleaned.startsWith('4') && !cleaned.startsWith('5') && !cleaned.startsWith('6') && 
        !cleaned.startsWith('7') && !cleaned.startsWith('8') && !cleaned.startsWith('9')) {
      // Assume US/Canada if no country code
      cleaned = '1' + cleaned;
    }
    
    return cleaned;
  }

  verifyWebhook(token: string, integrationId: number): boolean {
    const integration = this.integrations.get(integrationId);
    return integration?.config.webhookVerifyToken === token;
  }

  async destroyIntegration(integrationId: number): Promise<void> {
    const integration = this.integrations.get(integrationId);
    if (integration) {
      console.log(`🗑️ Destroying WhatsApp Business integration ${integrationId}`);
      this.integrations.delete(integrationId);
    }
  }

  getStatus(integrationId: number): string {
    const integration = this.integrations.get(integrationId);
    return integration?.status || 'not_found';
  }

  getConfig(integrationId: number): WhatsAppBusinessConfig | null {
    const integration = this.integrations.get(integrationId);
    return integration?.config || null;
  }

  getActiveIntegrations(): number[] {
    return Array.from(this.integrations.keys());
  }

  isReady(integrationId: number): boolean {
    const integration = this.integrations.get(integrationId);
    return integration?.status === 'connected';
  }
}

export const whatsappBusinessService = new WhatsAppBusinessService();
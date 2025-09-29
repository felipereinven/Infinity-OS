import { storage } from '../storage.js';

interface TelegramConfig {
  botToken: string;
  botUsername: string;
}

interface TelegramIntegration {
  integrationId: number;
  organizationId: number;
  config: TelegramConfig;
  status: 'connecting' | 'connected' | 'error' | 'disconnected';
}

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    date: number;
    chat: {
      id: number;
      type: string;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      last_name?: string;
      username?: string;
    };
    text?: string;
  };
}

class TelegramService {
  private integrations = new Map<number, TelegramIntegration>();
  private readonly API_BASE_URL = 'https://api.telegram.org/bot';
  private initialized = false;

  async initializeService(): Promise<void> {
    if (this.initialized) return;
    
    try {
      console.log('🤖 Initializing Telegram Service - loading integrations from database');
      
      // Load all Telegram integrations from database  
      const connectedIntegrations = await storage.getAllChatIntegrationsForInit();
      const telegramIntegrations = connectedIntegrations.filter(integration => 
        integration.platform?.name === 'telegram' && integration.isConnected
      );
      
      for (const dbIntegration of telegramIntegrations) {
        if (dbIntegration.isConnected && dbIntegration.accessToken && dbIntegration.webhookSecret) {
          
          const config: TelegramConfig = {
            botToken: dbIntegration.accessToken,
            botUsername: (dbIntegration.metadata as any)?.botUsername || ''
          };

          const integration: TelegramIntegration = {
            integrationId: dbIntegration.id,
            organizationId: dbIntegration.organizationId,
            config,
            status: 'connected'
          };

          this.integrations.set(dbIntegration.id, integration);
          console.log(`✅ Restored Telegram integration ${dbIntegration.id} for org ${dbIntegration.organizationId}`);
        }
      }
      
      this.initialized = true;
      console.log(`🎯 Telegram Service initialized with ${this.integrations.size} integrations`);
    } catch (error) {
      console.error('❌ Error initializing Telegram Service:', error);
      this.initialized = true; // Set to true anyway to prevent infinite retry
    }
  }

  async createIntegration(params: {
    integrationId: number;
    organizationId: number;
    botToken: string;
    botUsername: string;
  }): Promise<void> {
    // Ensure service is initialized
    await this.initializeService();
    
    const { integrationId, organizationId, botToken, botUsername } = params;
    
    console.log(`🤖 Setting up Telegram integration ${integrationId}`);

    const config: TelegramConfig = {
      botToken,
      botUsername
    };

    const integration: TelegramIntegration = {
      integrationId,
      organizationId,
      config,
      status: 'connecting'
    };

    this.integrations.set(integrationId, integration);

    try {
      // Test bot connection
      await this.testConnection(integration);
      
      // Set webhook
      await this.setWebhook(integration);
      
      integration.status = 'connected';
      
      // Update database
      await storage.updateChatIntegration(integrationId, {
        isConnected: true,
        status: 'connected',
        accessToken: botToken,
        webhookUrl: `${process.env.BASE_URL || 'http://localhost:5000'}/api/messaging/telegram/${integrationId}/webhook`,
        webhookSecret: 'telegram_webhook_secret',
        metadata: {
          botUsername
        }
      }, organizationId);
      
      console.log(`✅ Telegram integration ${integrationId} connected successfully`);
    } catch (error) {
      console.error(`❌ Error setting up Telegram integration ${integrationId}:`, error);
      integration.status = 'error';
      throw error;
    }
  }

  private async testConnection(integration: TelegramIntegration): Promise<void> {
    const response = await fetch(`${this.API_BASE_URL}${integration.config.botToken}/getMe`);
    
    if (!response.ok) {
      throw new Error(`Failed to test Telegram bot connection: ${response.statusText}`);
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(`Telegram API error: ${data.description}`);
    }

    console.log(`✅ Telegram bot @${data.result.username} connection verified`);
  }

  private async setWebhook(integration: TelegramIntegration): Promise<void> {
    const webhookUrl = `${process.env.BASE_URL || 'http://localhost:5000'}/api/messaging/telegram/${integration.integrationId}/webhook`;
    
    const response = await fetch(`${this.API_BASE_URL}${integration.config.botToken}/setWebhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: webhookUrl
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to set Telegram webhook: ${response.statusText}`);
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(`Telegram webhook setup error: ${data.description}`);
    }

    console.log(`✅ Telegram webhook set to: ${webhookUrl}`);
  }

  async sendMessage(integrationId: number, chatId: string, message: string): Promise<string> {
    // Ensure service is initialized
    await this.initializeService();
    
    const integration = this.integrations.get(integrationId);
    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    if (integration.status !== 'connected') {
      throw new Error(`Integration ${integrationId} is not connected`);
    }

    try {
      const response = await fetch(`${this.API_BASE_URL}${integration.config.botToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send Telegram message: ${response.statusText}`);
      }

      const data = await response.json();
      if (!data.ok) {
        throw new Error(`Telegram API error: ${data.description}`);
      }

      const messageId = data.result.message_id;
      console.log(`📤 Telegram message sent: ${messageId}`);

      // Find or create conversation
      const externalConversationId = `telegram_${chatId}`;
      let conversation = await storage.getConversationByExternalId(externalConversationId, integrationId, integration.organizationId);
      
      if (!conversation) {
        // Create conversation for this Telegram chat
        const chatInfo = data.result.chat;
        const participantName = chatInfo.first_name + (chatInfo.last_name ? ` ${chatInfo.last_name}` : '');
        
        conversation = await storage.createConversation({
          integrationId: integrationId,
          externalId: externalConversationId,
          contactName: participantName,
          contactPhone: chatInfo.username ? `@${chatInfo.username}` : chatId,
          lastMessageAt: new Date(),
          unreadCount: 0
        });
      }

      // Store outbound message
      await storage.createMessage({
        conversationId: conversation.id,
        externalId: messageId.toString(),
        content: message,
        messageType: 'text',
        direction: 'outbound',
        sentAt: new Date(),
        status: 'sent',
        metadata: {
          platform: 'telegram',
          chatId,
          messageId
        }
      });

      // Update conversation last message
      await storage.updateConversation(conversation.id, {
        lastMessageAt: new Date()
      }, integration.organizationId);

      return messageId.toString();
    } catch (error) {
      console.error(`❌ Error sending Telegram message:`, error);
      throw error;
    }
  }

  async handleWebhook(body: TelegramUpdate, integrationId: number): Promise<void> {
    try {
      // Ensure service is initialized
      await this.initializeService();
      
      console.log(`📥 Processing Telegram webhook for integration ${integrationId}`);

      if (!body.message) {
        console.log('⚠️ Ignoring non-message update');
        return;
      }

      const message = body.message;
      const chatId = message.chat.id.toString();
      const messageId = message.message_id.toString();
      const text = message.text || '';
      const senderName = message.from.first_name + (message.from.last_name ? ` ${message.from.last_name}` : '');

      const integration = this.integrations.get(integrationId);
      if (!integration) {
        console.error(`❌ Integration ${integrationId} not found`);
        return;
      }

      // Find or create conversation
      const externalConversationId = `telegram_${chatId}`;
      let conversation = await storage.getConversationByExternalId(externalConversationId, integrationId, integration.organizationId);
      
      if (!conversation) {
        conversation = await storage.createConversation({
          integrationId: integrationId,
          externalId: externalConversationId,
          contactName: senderName,
          contactPhone: message.from.username ? `@${message.from.username}` : chatId,
          lastMessageAt: new Date(message.date * 1000),
          unreadCount: 1
        });
      } else {
        // Update conversation with new message
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(message.date * 1000),
          unreadCount: (conversation.unreadCount || 0) + 1
        }, integration.organizationId);
      }

      // Store inbound message
      await storage.createMessage({
        conversationId: conversation.id,
        externalId: messageId,
        content: text,
        messageType: 'text',
        direction: 'inbound',
        sentAt: new Date(message.date * 1000),
        status: 'delivered',
        metadata: {
          platform: 'telegram',
          chatId,
          messageId,
          senderId: message.from.id.toString(),
          senderName
        }
      });

      console.log(`✅ Telegram message processed: ${messageId} in conversation ${conversation.id}`);
      
    } catch (error) {
      console.error('❌ Error processing Telegram webhook:', error);
      throw error;
    }
  }

  async disconnectIntegration(integrationId: number): Promise<void> {
    // Ensure service is initialized
    await this.initializeService();
    
    const integration = this.integrations.get(integrationId);
    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    try {
      // Remove webhook
      await fetch(`${this.API_BASE_URL}${integration.config.botToken}/deleteWebhook`, {
        method: 'POST'
      });

      this.integrations.delete(integrationId);

      // Update database
      await storage.updateChatIntegration(integrationId, {
        isConnected: false,
        status: 'disconnected'
      }, integration.organizationId);

      console.log(`🔌 Telegram integration ${integrationId} disconnected`);
    } catch (error) {
      console.error(`❌ Error disconnecting Telegram integration ${integrationId}:`, error);
      throw error;
    }
  }

  async getIntegrationStatus(integrationId: number): Promise<string | null> {
    // Ensure service is initialized
    await this.initializeService();
    
    const integration = this.integrations.get(integrationId);
    return integration ? integration.status : null;
  }

  getActiveIntegrations(): number[] {
    return Array.from(this.integrations.keys()).filter(id => {
      const integration = this.integrations.get(id);
      return integration?.status === 'connected';
    });
  }
}

export const telegramService = new TelegramService();
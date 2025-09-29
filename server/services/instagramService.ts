import { storage } from '../storage.js';
import crypto from 'crypto';

interface InstagramConfig {
  accessToken: string;
  instagramUserId: string;
  appId: string;
  appSecret: string;
}

interface InstagramIntegration {
  integrationId: number;
  organizationId: number;
  config: InstagramConfig;
  status: 'connecting' | 'connected' | 'error' | 'disconnected';
}

interface InstagramWebhookPayload {
  object: string;
  entry: Array<{
    id: string;
    time: number;
    changes: Array<{
      field: string;
      value: {
        messaging?: Array<{
          sender: { id: string };
          recipient: { id: string };
          timestamp: number;
          message?: {
            mid: string;
            text?: string;
            attachments?: any[];
          };
          delivery?: {
            mids: string[];
            watermark: number;
          };
          read?: {
            watermark: number;
          };
        }>;
      };
    }>;
  }>;
}

class InstagramService {
  private integrations = new Map<number, InstagramIntegration>();
  private readonly API_BASE_URL = 'https://graph.facebook.com/v21.0';
  private initialized = false;
  private refreshInterval?: NodeJS.Timeout;

  async initializeService(): Promise<void> {
    if (this.initialized) return;
    
    try {
      console.log('📸 Initializing Instagram Service - loading integrations from database');
      
      // Load all Instagram integrations from database  
      const connectedIntegrations = await storage.getAllChatIntegrationsForInit();
      const instagramIntegrations = connectedIntegrations.filter(integration => 
        integration.platform?.name === 'instagram' && integration.isConnected
      );
      
      for (const dbIntegration of instagramIntegrations) {
        if (dbIntegration.isConnected && dbIntegration.accessToken && dbIntegration.webhookSecret) {
          
          const config: InstagramConfig = {
            accessToken: dbIntegration.accessToken,
            instagramUserId: (dbIntegration.metadata as any)?.instagramUserId || '',
            appId: (dbIntegration.metadata as any)?.appId || '',
            appSecret: dbIntegration.webhookSecret
          };

          // Check token expiry on initialization and refresh if needed
          const tokenExpiresAt = (dbIntegration.metadata as any)?.tokenExpiresAt;
          if (tokenExpiresAt) {
            const expiryDate = new Date(tokenExpiresAt);
            const refreshThreshold = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)); // 7 days
            if (expiryDate <= refreshThreshold) {
              console.log(`🔄 Instagram token for integration ${dbIntegration.id} needs refresh on startup`);
              // Schedule refresh after adding to integrations map
              setTimeout(async () => {
                try {
                  await this.refreshAccessToken(dbIntegration.id);
                } catch (error) {
                  console.error(`❌ Failed to refresh token on startup for integration ${dbIntegration.id}:`, error);
                }
              }, 1000);
            }
          }

          const integration: InstagramIntegration = {
            integrationId: dbIntegration.id,
            organizationId: dbIntegration.organizationId,
            config,
            status: 'connected'
          };

          this.integrations.set(dbIntegration.id, integration);
          console.log(`✅ Restored Instagram integration ${dbIntegration.id} for org ${dbIntegration.organizationId}`);
        }
      }
      
      this.initialized = true;
      console.log(`🎯 Instagram Service initialized with ${this.integrations.size} integrations`);
      
      // Start periodic token refresh scheduler (every 24 hours)
      this.startTokenRefreshScheduler();
    } catch (error) {
      console.error('❌ Error initializing Instagram Service:', error);
      this.initialized = true; // Set to true anyway to prevent infinite retry
    }
  }

  async createIntegration(params: {
    integrationId: number;
    organizationId: number;
    accessToken: string;
    instagramUserId: string;
    appId: string;
    appSecret: string;
    expiresIn?: number;
  }): Promise<void> {
    // Ensure service is initialized
    await this.initializeService();
    
    const { integrationId, organizationId, accessToken, instagramUserId, appId, appSecret } = params;
    
    console.log(`📸 Setting up Instagram integration ${integrationId}`);

    const config: InstagramConfig = {
      accessToken,
      instagramUserId,
      appId,
      appSecret
    };

    const integration: InstagramIntegration = {
      integrationId,
      organizationId,
      config,
      status: 'connecting'
    };

    this.integrations.set(integrationId, integration);

    try {
      // Test account connection
      await this.testConnection(integration);
      
      // Set webhook for Instagram messages
      await this.setWebhook(integration);
      
      integration.status = 'connected';
      
      // Update database with token expiry info
      await storage.updateChatIntegration(integrationId, {
        isConnected: true,
        status: 'connected',
        accessToken: accessToken,
        webhookUrl: `${process.env.BASE_URL || 'http://localhost:5000'}/api/messaging/instagram/${integrationId}/webhook`,
        webhookSecret: appSecret,
        metadata: {
          instagramUserId,
          appId,
          tokenExpiresAt: new Date(Date.now() + ((params.expiresIn || 5184000) * 1000)).toISOString()
        }
      }, organizationId);
      
      console.log(`✅ Instagram integration ${integrationId} connected successfully`);
    } catch (error) {
      console.error(`❌ Error setting up Instagram integration ${integrationId}:`, error);
      integration.status = 'error';
      throw error;
    }
  }

  private async testConnection(integration: InstagramIntegration): Promise<void> {
    const response = await fetch(`${this.API_BASE_URL}/${integration.config.instagramUserId}?fields=id,username&access_token=${integration.config.accessToken}`);
    
    if (!response.ok) {
      throw new Error(`Failed to test Instagram connection: ${response.statusText}`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(`Instagram API error: ${data.error.message}`);
    }

    console.log(`✅ Instagram account @${data.username} connection verified`);
  }

  private async setWebhook(integration: InstagramIntegration): Promise<void> {
    const webhookUrl = `${process.env.BASE_URL || 'http://localhost:5000'}/api/messaging/instagram/${integration.integrationId}/webhook`;
    
    // Note: Instagram webhooks are configured through Facebook App settings, not API
    // This is a placeholder for future webhook configuration
    console.log(`⚠️ Instagram webhook should be configured in Meta Developer Console for ${webhookUrl}`);
    console.log(`⚠️ Required webhook events: messages, messaging_postbacks`);
  }

  async sendMessage(integrationId: number, recipientId: string, message: string): Promise<string> {
    // Ensure service is initialized
    await this.initializeService();
    
    // Check and refresh token if needed before sending message
    await this.checkAndRefreshToken(integrationId);
    
    const integration = this.integrations.get(integrationId);
    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    if (integration.status !== 'connected') {
      throw new Error(`Integration ${integrationId} is not connected`);
    }

    try {
      const response = await fetch(`${this.API_BASE_URL}/${integration.config.instagramUserId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${integration.config.accessToken}`
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text: message }
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send Instagram message: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(`Instagram API error: ${data.error.message}`);
      }

      const messageId = data.message_id;
      console.log(`📤 Instagram message sent: ${messageId}`);

      // Find or create conversation
      const externalConversationId = `instagram_${recipientId}`;
      let conversation = await storage.getConversationByExternalId(externalConversationId, integrationId, integration.organizationId);
      
      if (!conversation) {
        // Create conversation for this Instagram chat
        conversation = await storage.createConversation({
          integrationId: integrationId,
          externalId: externalConversationId,
          contactName: `Instagram User ${recipientId}`,
          contactPhone: `instagram:${recipientId}`,
          lastMessageAt: new Date(),
          unreadCount: 0
        });
      }

      // Store outbound message
      await storage.createMessage({
        conversationId: conversation.id,
        externalId: messageId,
        content: message,
        messageType: 'text',
        direction: 'outbound',
        sentAt: new Date(),
        status: 'sent',
        metadata: {
          platform: 'instagram',
          recipientId,
          messageId
        }
      });

      // Update conversation last message
      await storage.updateConversation(conversation.id, {
        lastMessageAt: new Date()
      }, integration.organizationId);

      return messageId;
    } catch (error) {
      console.error(`❌ Error sending Instagram message:`, error);
      throw error;
    }
  }

  async handleWebhook(body: InstagramWebhookPayload, integrationId: number): Promise<void> {
    try {
      // Ensure service is initialized
      await this.initializeService();
      
      console.log(`📥 Processing Instagram webhook for integration ${integrationId}`);

      if (!body.entry || body.entry.length === 0) {
        console.log('⚠️ Ignoring webhook without entries');
        return;
      }

      const integration = this.integrations.get(integrationId);
      if (!integration) {
        console.error(`❌ Integration ${integrationId} not found`);
        return;
      }

      // Process each entry and its changes
      for (const entry of body.entry) {
        if (!entry.changes) continue;
        
        for (const change of entry.changes) {
          if (change.field === 'messages' && change.value.messaging) {
            for (const messagingEvent of change.value.messaging) {
              if (messagingEvent.message) {
                await this.handleIncomingMessage(messagingEvent, integration);
              } else if (messagingEvent.delivery) {
                await this.handleDeliveryUpdate(messagingEvent, integration);
              } else if (messagingEvent.read) {
                await this.handleReadUpdate(messagingEvent, integration);
              }
            }
          }
        }
      }
      
    } catch (error) {
      console.error('❌ Error processing Instagram webhook:', error);
      throw error;
    }
  }

  private async handleIncomingMessage(messagingEvent: any, integration: InstagramIntegration): Promise<void> {
    const senderId = messagingEvent.sender.id;
    const messageId = messagingEvent.message.mid;
    const text = messagingEvent.message.text || '';
    const timestamp = messagingEvent.timestamp;

    // Find or create conversation
    const externalConversationId = `instagram_${senderId}`;
    let conversation = await storage.getConversationByExternalId(externalConversationId, integration.integrationId, integration.organizationId);
    
    if (!conversation) {
      conversation = await storage.createConversation({
        integrationId: integration.integrationId,
        externalId: externalConversationId,
        contactName: `Instagram User ${senderId}`,
        contactPhone: `instagram:${senderId}`,
        lastMessageAt: new Date(timestamp),
        unreadCount: 1
      });
    } else {
      // Update conversation with new message
      await storage.updateConversation(conversation.id, {
        lastMessageAt: new Date(timestamp),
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
      sentAt: new Date(timestamp),
      status: 'delivered',
      metadata: {
        platform: 'instagram',
        senderId,
        messageId
      }
    });

    console.log(`✅ Instagram message processed: ${messageId} in conversation ${conversation.id}`);
  }

  private async handleDeliveryUpdate(messagingEvent: any, integration: InstagramIntegration): Promise<void> {
    const messageIds = messagingEvent.delivery.mids;
    
    for (const messageId of messageIds) {
      try {
        const message = await storage.getMessageByExternalId(messageId, integration.integrationId);
        if (message) {
          await storage.updateMessage(message.id, { status: 'delivered' }, integration.organizationId);
          console.log(`📬 Instagram message ${messageId} marked as delivered`);
        }
      } catch (error) {
        console.error(`❌ Error updating delivery status for message ${messageId}:`, error);
      }
    }
  }

  private async handleReadUpdate(messagingEvent: any, integration: InstagramIntegration): Promise<void> {
    const watermark = messagingEvent.read.watermark;
    
    // Mark messages as read up to the watermark timestamp
    try {
      const conversation = await storage.getConversationByExternalId(
        `instagram_${messagingEvent.sender.id}`, 
        integration.integrationId, 
        integration.organizationId
      );
      
      if (conversation) {
        // Reset unread count for this conversation
        await storage.updateConversation(conversation.id, {
          unreadCount: 0
        }, integration.organizationId);
        
        console.log(`👀 Instagram conversation ${conversation.id} marked as read`);
      }
    } catch (error) {
      console.error(`❌ Error updating read status:`, error);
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
      // Note: Instagram webhooks are managed through Facebook App settings
      // Cannot programmatically remove webhooks via API
      console.log(`⚠️ Instagram webhook must be manually removed from Meta Developer Console`);

      this.integrations.delete(integrationId);

      // Update database
      await storage.updateChatIntegration(integrationId, {
        isConnected: false,
        status: 'disconnected'
      }, integration.organizationId);

      console.log(`🔌 Instagram integration ${integrationId} disconnected`);
    } catch (error) {
      console.error(`❌ Error disconnecting Instagram integration ${integrationId}:`, error);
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

  // OAuth helper methods
  generateOAuthUrl(appId: string, redirectUri: string, state: string): string {
    const scopes = ['instagram_manage_messages', 'pages_messaging'];
    const baseUrl = 'https://www.facebook.com/v21.0/dialog/oauth';
    
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      scope: scopes.join(','),
      response_type: 'code',
      state: state
    });

    return `${baseUrl}?${params.toString()}`;
  }

  async exchangeCodeForToken(appId: string, appSecret: string, code: string, redirectUri: string): Promise<{ accessToken: string; expiresIn: number }> {
    // Step 1: Exchange code for short-lived token
    const shortTokenResponse = await fetch(`${this.API_BASE_URL}/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: redirectUri,
        code: code
      })
    });

    if (!shortTokenResponse.ok) {
      throw new Error(`Failed to exchange code for token: ${shortTokenResponse.statusText}`);
    }

    const shortTokenData = await shortTokenResponse.json();
    if (shortTokenData.error) {
      throw new Error(`OAuth error: ${shortTokenData.error.message}`);
    }

    // Step 2: Exchange short-lived token for long-lived token (60 days)
    const longTokenParams = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: shortTokenData.access_token
    });

    const longTokenResponse = await fetch(`${this.API_BASE_URL}/oauth/access_token?${longTokenParams.toString()}`);

    if (!longTokenResponse.ok) {
      console.warn('⚠️ Failed to get long-lived token, using short-lived token');
      return {
        accessToken: shortTokenData.access_token,
        expiresIn: shortTokenData.expires_in || 3600
      };
    }

    const longTokenData = await longTokenResponse.json();
    if (longTokenData.error) {
      console.warn('⚠️ Long-lived token error, using short-lived token:', longTokenData.error.message);
      return {
        accessToken: shortTokenData.access_token,
        expiresIn: shortTokenData.expires_in || 3600
      };
    }

    console.log(`🔑 Instagram long-lived token obtained, expires in ${longTokenData.expires_in || 5184000} seconds`);
    
    return {
      accessToken: longTokenData.access_token,
      expiresIn: longTokenData.expires_in || 5184000 // 60 days default
    };
  }

  // Webhook signature verification for security
  verifyWebhookSignature(body: string, signature: string, appSecret: string): boolean {
    if (!signature) {
      console.error('❌ Missing X-Hub-Signature-256 header');
      return false;
    }

    try {
      const expectedSignature = 'sha256=' + crypto
        .createHmac('sha256', appSecret)
        .update(body, 'utf8')
        .digest('hex');

      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      );
    } catch (error) {
      console.error('❌ Error verifying webhook signature:', error);
      return false;
    }
  }

  // Refresh token before expiration
  async refreshAccessToken(integrationId: number): Promise<void> {
    const integration = this.integrations.get(integrationId);
    if (!integration) {
      throw new Error(`Integration ${integrationId} not found for token refresh`);
    }

    try {
      // Exchange current token for new long-lived token
      const refreshParams = new URLSearchParams({
        grant_type: 'fb_exchange_token',
        client_id: integration.config.appId,
        client_secret: integration.config.appSecret,
        fb_exchange_token: integration.config.accessToken
      });

      const response = await fetch(`${this.API_BASE_URL}/oauth/access_token?${refreshParams.toString()}`);

      if (!response.ok) {
        throw new Error(`Failed to refresh token: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(`Token refresh error: ${data.error.message}`);
      }

      // Update integration with new token
      integration.config.accessToken = data.access_token;

      // Update database with new token and expiry
      const updatedMetadata = {
        instagramUserId: integration.config.instagramUserId,
        appId: integration.config.appId,
        tokenExpiresAt: new Date(Date.now() + ((data.expires_in || 5184000) * 1000)).toISOString()
      };

      await storage.updateChatIntegration(integrationId, {
        accessToken: data.access_token,
        metadata: updatedMetadata
      }, integration.organizationId);

      console.log(`🔄 Instagram token refreshed for integration ${integrationId}, expires in ${data.expires_in} seconds`);
    } catch (error) {
      console.error(`❌ Error refreshing token for integration ${integrationId}:`, error);
      throw error;
    }
  }

  // Check if token needs refresh (refresh 7 days before expiration)
  async checkAndRefreshToken(integrationId: number): Promise<void> {
    try {
      const integration = this.integrations.get(integrationId);
      if (!integration) return;

      const metadata = (integration.config as any);
      const tokenExpiresAt = metadata?.tokenExpiresAt;
      
      if (!tokenExpiresAt) {
        // No expiry info, try to refresh anyway
        console.log(`⚠️ No token expiry info for integration ${integrationId}, attempting refresh`);
        await this.refreshAccessToken(integrationId);
        return;
      }

      const expiryDate = new Date(tokenExpiresAt);
      const refreshThreshold = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)); // 7 days from now

      if (expiryDate <= refreshThreshold) {
        console.log(`🔄 Instagram token for integration ${integrationId} needs refresh (expires ${expiryDate})`);
        await this.refreshAccessToken(integrationId);
      }
    } catch (error) {
      console.error(`❌ Error checking token expiry for integration ${integrationId}:`, error);
    }
  }

  // Start periodic token refresh scheduler
  private startTokenRefreshScheduler(): void {
    // Clear existing interval if any
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }

    // Run token refresh check every 24 hours
    this.refreshInterval = setInterval(async () => {
      try {
        console.log('🔄 Running scheduled Instagram token refresh check...');
        
        // Check all active integrations
        for (const [integrationId, integration] of this.integrations) {
          if (integration.status === 'connected') {
            await this.checkAndRefreshToken(integrationId);
          }
        }
        
        console.log('✅ Scheduled Instagram token refresh check completed');
      } catch (error) {
        console.error('❌ Error in scheduled token refresh:', error);
      }
    }, 24 * 60 * 60 * 1000); // 24 hours

    console.log('⏰ Instagram token refresh scheduler started (24h interval)');
  }

  // Stop the scheduler (for cleanup)
  stopTokenRefreshScheduler(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = undefined;
      console.log('🛑 Instagram token refresh scheduler stopped');
    }
  }

  async getInstagramUserId(accessToken: string): Promise<{ id: string; username: string }> {
    const response = await fetch(`${this.API_BASE_URL}/me?fields=id,username&access_token=${accessToken}`);
    
    if (!response.ok) {
      throw new Error(`Failed to get Instagram user info: ${response.statusText}`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(`Instagram API error: ${data.error.message}`);
    }

    return {
      id: data.id,
      username: data.username
    };
  }
}

export const instagramService = new InstagramService();
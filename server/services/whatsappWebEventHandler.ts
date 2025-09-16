import { whatsappWebService, type WhatsAppMessage, type QRCodeData } from './whatsappWebService';
import { storage } from '../storage';
import { sseEventManager } from './sseEventManager';
import type { InsertConversation, InsertMessage } from '@shared/schema';

export class WhatsAppWebEventHandler {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) {
      console.log('🔄 WhatsApp Web event handler already initialized');
      return;
    }

    // Register all event listeners
    this.registerQRGeneratedListener();
    this.registerAuthenticatedListener();
    this.registerReadyListener();
    this.registerDisconnectedListener();
    this.registerMessageListener();
    this.registerErrorListener();

    this.initialized = true;
    console.log('✅ WhatsApp Web event handler initialized successfully');
  }

  private registerQRGeneratedListener(): void {
    whatsappWebService.on('qr_generated', async (qrData: QRCodeData) => {
      try {
        console.log(`📱 QR generated event received for integration ${qrData.integrationId}`);
        
        // Update integration status in storage
        await storage.updateChatIntegration(qrData.integrationId, {
          webSessionStatus: 'qr_generated',
          syncStatus: 'qr_required',
          qrGeneratedAt: new Date()
        });

        // Get integration to find user ID for SSE
        const integrations = await storage.getChatIntegrations(0); // We need to find the user
        const integration = integrations.find(int => int.id === qrData.integrationId);
        
        if (integration) {
          // Send SSE event to user
          sseEventManager.sendToUser(integration.agencyUserId, {
            type: 'connection_status',
            data: {
              integrationId: qrData.integrationId,
              status: 'qr_generated',
              qrCode: qrData.qrCode,
              timestamp: qrData.timestamp,
              message: 'QR code generated, scan with WhatsApp to connect'
            },
            integrationId: qrData.integrationId
          });

          console.log(`✅ QR generated event processed for integration ${qrData.integrationId}, user ${integration.agencyUserId}`);
        }
      } catch (error) {
        console.error('❌ Error processing QR generated event:', error);
      }
    });
  }

  private registerAuthenticatedListener(): void {
    whatsappWebService.on('authenticated', async (eventData: { integrationId: number }) => {
      try {
        console.log(`🔐 Authentication event received for integration ${eventData.integrationId}`);
        
        // Update integration status
        await storage.updateChatIntegration(eventData.integrationId, {
          webSessionStatus: 'authenticated',
          syncStatus: 'authenticating'
        });

        // Get integration for SSE
        const integrations = await storage.getChatIntegrations(0);
        const integration = integrations.find(int => int.id === eventData.integrationId);
        
        if (integration) {
          sseEventManager.sendToUser(integration.agencyUserId, {
            type: 'connection_status',
            data: {
              integrationId: eventData.integrationId,
              status: 'authenticated',
              timestamp: Date.now(),
              message: 'WhatsApp authenticated successfully'
            },
            integrationId: eventData.integrationId
          });

          console.log(`✅ Authentication event processed for integration ${eventData.integrationId}, user ${integration.agencyUserId}`);
        }
      } catch (error) {
        console.error('❌ Error processing authentication event:', error);
      }
    });
  }

  private registerReadyListener(): void {
    whatsappWebService.on('ready', async (eventData: { 
      integrationId: number; 
      phoneNumber: string; 
      info: { pushname?: string; platform?: string } 
    }) => {
      try {
        console.log(`🚀 Ready event received for integration ${eventData.integrationId}, phone: ${eventData.phoneNumber}`);
        
        // Update integration with connection details
        await storage.updateChatIntegration(eventData.integrationId, {
          webSessionStatus: 'connected',
          syncStatus: 'synced',
          connectedAt: new Date(),
          phoneNumber: eventData.phoneNumber,
          lastSyncAt: new Date()
        });

        // Get integration for SSE
        const integrations = await storage.getChatIntegrations(0);
        const integration = integrations.find(int => int.id === eventData.integrationId);
        
        if (integration) {
          sseEventManager.sendToUser(integration.agencyUserId, {
            type: 'connection_status',
            data: {
              integrationId: eventData.integrationId,
              status: 'connected',
              phoneNumber: eventData.phoneNumber,
              pushname: eventData.info.pushname,
              platform: eventData.info.platform,
              timestamp: Date.now(),
              message: 'WhatsApp Web connected and ready'
            },
            integrationId: eventData.integrationId
          });

          console.log(`✅ Ready event processed for integration ${eventData.integrationId}, user ${integration.agencyUserId}`);
        }
      } catch (error) {
        console.error('❌ Error processing ready event:', error);
      }
    });
  }

  private registerDisconnectedListener(): void {
    whatsappWebService.on('disconnected', async (eventData: { integrationId: number; reason: string }) => {
      try {
        console.log(`🔌 Disconnected event received for integration ${eventData.integrationId}, reason: ${eventData.reason}`);
        
        // Update integration status
        await storage.updateChatIntegration(eventData.integrationId, {
          webSessionStatus: 'disconnected',
          syncStatus: 'pending'
        });

        // Get integration for SSE
        const integrations = await storage.getChatIntegrations(0);
        const integration = integrations.find(int => int.id === eventData.integrationId);
        
        if (integration) {
          sseEventManager.sendToUser(integration.agencyUserId, {
            type: 'connection_status',
            data: {
              integrationId: eventData.integrationId,
              status: 'disconnected',
              reason: eventData.reason,
              timestamp: Date.now(),
              message: 'WhatsApp Web disconnected'
            },
            integrationId: eventData.integrationId
          });

          console.log(`✅ Disconnected event processed for integration ${eventData.integrationId}, user ${integration.agencyUserId}`);
        }
      } catch (error) {
        console.error('❌ Error processing disconnected event:', error);
      }
    });
  }

  private registerMessageListener(): void {
    whatsappWebService.on('message', async (waMessage: WhatsAppMessage) => {
      try {
        console.log(`📨 Message received for integration ${waMessage.integrationId} from ${waMessage.fromNumber}`);
        
        // Get integration details to find agency user
        const integrations = await storage.getChatIntegrations(0);
        const integration = integrations.find(int => int.id === waMessage.integrationId);
        
        if (!integration) {
          console.error(`Integration ${waMessage.integrationId} not found for message processing`);
          return;
        }

        // Find or create conversation using efficient storage method
        let conversation = await storage.getConversationByExternalChatId(waMessage.chatId, waMessage.integrationId);
        
        if (!conversation) {
          // Create new conversation
          const conversationData: InsertConversation = {
            integrationId: waMessage.integrationId,
            platformId: integration.platformId,
            externalId: waMessage.chatId,
            customerPhone: waMessage.fromNumber,
            customerName: waMessage.senderName || waMessage.fromNumber,
            assignedUserId: integration.agencyUserId,
            status: 'active',
            lastMessageAt: new Date(waMessage.timestamp),
            unreadCount: waMessage.isFromCustomer ? 1 : 0
          };
          
          conversation = await storage.createConversation(conversationData);
          console.log(`📝 Created new conversation ${conversation.id} for chat ${waMessage.chatId}`);
        }

        // Create message record
        const messageData: InsertMessage = {
          conversationId: conversation.id,
          integrationId: waMessage.integrationId,
          externalId: waMessage.messageId,
          content: waMessage.body,
          type: waMessage.type,
          isFromCustomer: waMessage.isFromCustomer,
          senderName: waMessage.senderName,
          mediaUrl: waMessage.mediaUrl,
          isRead: !waMessage.isFromCustomer // Mark outgoing messages as read
        };

        const message = await storage.createMessage(messageData);

        // Update conversation with latest message info
        await storage.updateConversation(conversation.id, {
          lastMessageAt: new Date(waMessage.timestamp),
          lastMessagePreview: waMessage.body?.substring(0, 100),
          unreadCount: waMessage.isFromCustomer 
            ? (conversation.unreadCount || 0) + 1 
            : conversation.unreadCount
        });

        // Send SSE events for real-time updates
        sseEventManager.sendToUser(integration.agencyUserId, {
          type: 'message_created',
          data: {
            message,
            conversation,
            integrationId: waMessage.integrationId,
            isFromCustomer: waMessage.isFromCustomer
          },
          integrationId: waMessage.integrationId
        });

        // Also send conversation update event
        sseEventManager.sendToUser(integration.agencyUserId, {
          type: 'conversation_updated',
          data: {
            conversationId: conversation.id,
            integrationId: waMessage.integrationId,
            lastMessageContent: waMessage.body,
            unreadCount: waMessage.isFromCustomer 
              ? (conversation.unreadCount || 0) + 1 
              : conversation.unreadCount,
            timestamp: waMessage.timestamp
          },
          integrationId: waMessage.integrationId
        });

        console.log(`✅ Message processed: conversation ${conversation.id}, message ${message.id}, user ${integration.agencyUserId}`);
        
      } catch (error) {
        console.error('❌ Error processing message event:', error);
      }
    });
  }

  private registerErrorListener(): void {
    whatsappWebService.on('error', async (errorData: { integrationId: number; error: string }) => {
      try {
        console.log(`❌ Error event received for integration ${errorData.integrationId}: ${errorData.error}`);
        
        // Update integration with error status
        await storage.updateChatIntegration(errorData.integrationId, {
          webSessionStatus: 'error',
          syncStatus: 'error',
          errorMessage: errorData.error
        });

        // Get integration for SSE
        const integrations = await storage.getChatIntegrations(0);
        const integration = integrations.find(int => int.id === errorData.integrationId);
        
        if (integration) {
          sseEventManager.sendToUser(integration.agencyUserId, {
            type: 'connection_status',
            data: {
              integrationId: errorData.integrationId,
              status: 'error',
              error: errorData.error,
              timestamp: Date.now(),
              message: 'WhatsApp Web connection error'
            },
            integrationId: errorData.integrationId
          });

          console.log(`✅ Error event processed for integration ${errorData.integrationId}, user ${integration.agencyUserId}`);
        }
      } catch (error) {
        console.error('❌ Error processing error event:', error);
      }
    });
  }


  // Method to restore existing connections on server restart
  async restoreConnections(): Promise<void> {
    try {
      console.log('🔄 Restoring WhatsApp Web connections...');
      
      // Get all integrations that were previously connected
      const allIntegrations = await storage.getChatIntegrations(0);
      const whatsappIntegrations = allIntegrations.filter(int => 
        int.connectionType === 'whatsapp_web' && 
        int.webSessionStatus === 'connected'
      );

      for (const integration of whatsappIntegrations) {
        try {
          // Try to restore the connection
          await whatsappWebService.createIntegration({
            integrationId: integration.id,
            sessionPath: `uploads/whatsapp/sessions/session_${integration.id}`,
            agencyUserId: integration.agencyUserId
          });
          
          console.log(`✅ Restored WhatsApp Web connection for integration ${integration.id}`);
        } catch (error) {
          console.error(`❌ Failed to restore integration ${integration.id}:`, error);
          
          // Update status to disconnected if restoration fails
          await storage.updateChatIntegration(integration.id, {
            webSessionStatus: 'disconnected',
            syncStatus: 'pending'
          });
        }
      }
      
      console.log(`🔄 Restoration complete. Processed ${whatsappIntegrations.length} integrations`);
    } catch (error) {
      console.error('❌ Error during connection restoration:', error);
    }
  }

  async cleanup(): Promise<void> {
    if (this.initialized) {
      whatsappWebService.removeAllListeners();
      this.initialized = false;
      console.log('🧹 WhatsApp Web event handler cleaned up');
    }
  }
}

// Export singleton instance
export const whatsappWebEventHandler = new WhatsAppWebEventHandler();
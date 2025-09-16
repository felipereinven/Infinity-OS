import pkg from 'whatsapp-web.js';
const { Client, LocalAuth, MessageMedia } = pkg;
import QRCode from 'qrcode';
import * as fs from 'fs';
import * as path from 'path';
import { EventEmitter } from 'events';

export interface WhatsAppWebConfig {
  integrationId: number;
  sessionPath: string;
  agencyUserId: number;
}

export interface QRCodeData {
  integrationId: number;
  qrCode: string; // base64 data URL
  timestamp: number;
}

export interface WhatsAppMessage {
  integrationId: number;
  messageId: string;
  chatId: string;
  fromNumber: string;
  body: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'document';
  mediaUrl?: string;
  timestamp: number;
  isFromCustomer: boolean;
  senderName?: string;
}

export class WhatsAppWebService extends EventEmitter {
  private clients: Map<number, any> = new Map();
  private configs: Map<number, WhatsAppWebConfig> = new Map();
  private qrCodes: Map<number, QRCodeData> = new Map();
  private readonly sessionsDir = path.join(process.cwd(), 'uploads', 'whatsapp', 'sessions');

  constructor() {
    super();
    this.ensureDirectoriesExist();
  }

  private ensureDirectoriesExist(): void {
    const dirs = [
      this.sessionsDir,
      path.join(process.cwd(), 'uploads', 'whatsapp', 'media'),
      path.join(process.cwd(), 'uploads', 'whatsapp', 'qrcodes')
    ];
    
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async createIntegration(config: WhatsAppWebConfig): Promise<void> {
    const { integrationId } = config;
    
    if (this.clients.has(integrationId)) {
      throw new Error(`Integration ${integrationId} already exists`);
    }

    this.configs.set(integrationId, config);
    
    const sessionPath = path.join(this.sessionsDir, `session_${integrationId}`);
    
    const client = new Client({
      authStrategy: new LocalAuth({
        clientId: `integration_${integrationId}`,
        dataPath: sessionPath
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      }
    });

    // QR Code generation
    client.on('qr', async (qr) => {
      try {
        const qrDataUrl = await QRCode.toDataURL(qr, {
          errorCorrectionLevel: 'M',
          margin: 1,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });

        const qrData: QRCodeData = {
          integrationId,
          qrCode: qrDataUrl,
          timestamp: Date.now()
        };

        this.qrCodes.set(integrationId, qrData);
        
        // Emit QR event for real-time updates
        this.emit('qr_generated', qrData);
        
        console.log(`📱 QR generated for integration ${integrationId}`);
      } catch (error) {
        console.error('❌ Error generating QR code:', error);
        this.emit('error', { integrationId, error: 'Failed to generate QR code' });
      }
    });

    // Authentication status
    client.on('authenticated', () => {
      console.log(`✅ WhatsApp Web authenticated for integration ${integrationId}`);
      this.emit('authenticated', { integrationId });
    });

    // Ready status
    client.on('ready', async () => {
      console.log(`🚀 WhatsApp Web ready for integration ${integrationId}`);
      
      // Get phone number info
      const info = client.info;
      const phoneNumber = info?.wid?.user || 'unknown';
      
      this.emit('ready', { 
        integrationId, 
        phoneNumber,
        info: {
          pushname: info?.pushname,
          platform: info?.platform
        }
      });
    });

    // Disconnection handling
    client.on('disconnected', (reason) => {
      console.log(`🔌 WhatsApp Web disconnected for integration ${integrationId}:`, reason);
      this.clients.delete(integrationId);
      this.qrCodes.delete(integrationId);
      this.emit('disconnected', { integrationId, reason });
    });

    // Message handling
    client.on('message', async (message) => {
      try {
        const chat = await message.getChat();
        const contact = await message.getContact();
        
        const waMessage: WhatsAppMessage = {
          integrationId,
          messageId: message.id._serialized,
          chatId: chat.id._serialized,
          fromNumber: contact.number,
          body: message.body,
          type: this.getMessageType(message.type),
          timestamp: message.timestamp * 1000,
          isFromCustomer: !message.fromMe,
          senderName: contact.name || contact.pushname || await contact.getFormattedNumber()
        };

        // Handle media
        if (message.hasMedia) {
          try {
            const media = await message.downloadMedia();
            const mediaPath = await this.saveMedia(integrationId, media, message.id._serialized);
            waMessage.mediaUrl = mediaPath;
          } catch (error) {
            console.error('❌ Error downloading media:', error);
          }
        }

        this.emit('message', waMessage);
        
      } catch (error) {
        console.error('❌ Error processing message:', error);
      }
    });

    this.clients.set(integrationId, client);
    
    try {
      await client.initialize();
    } catch (error) {
      console.error(`❌ Error initializing WhatsApp Web client ${integrationId}:`, error);
      this.clients.delete(integrationId);
      this.configs.delete(integrationId);
      throw error;
    }
  }

  async sendMessage(integrationId: number, chatId: string, content: string, mediaPath?: string): Promise<string> {
    const client = this.clients.get(integrationId);
    if (!client) {
      throw new Error(`Integration ${integrationId} not found or not ready`);
    }

    try {
      let sentMessage;
      
      if (mediaPath && fs.existsSync(mediaPath)) {
        const media = (MessageMedia as any).fromFilePath(mediaPath);
        sentMessage = await client.sendMessage(chatId, media, { caption: content || '' });
      } else {
        sentMessage = await client.sendMessage(chatId, content);
      }

      return sentMessage.id._serialized;
    } catch (error) {
      console.error('❌ Error sending WhatsApp message:', error);
      throw error;
    }
  }

  async disconnectIntegration(integrationId: number): Promise<void> {
    const client = this.clients.get(integrationId);
    if (client) {
      try {
        await client.destroy();
      } catch (error) {
        console.error(`❌ Error disconnecting integration ${integrationId}:`, error);
      }
      
      this.clients.delete(integrationId);
      this.configs.delete(integrationId);
      this.qrCodes.delete(integrationId);
    }
  }

  getQRCode(integrationId: number): QRCodeData | null {
    return this.qrCodes.get(integrationId) || null;
  }

  isIntegrationReady(integrationId: number): boolean {
    const client = this.clients.get(integrationId);
    return client ? client.info !== null : false;
  }

  getIntegrationStatus(integrationId: number): 'disconnected' | 'qr_generated' | 'connected' | 'error' {
    if (!this.clients.has(integrationId)) {
      return 'disconnected';
    }
    
    if (this.qrCodes.has(integrationId)) {
      return 'qr_generated';
    }
    
    if (this.isIntegrationReady(integrationId)) {
      return 'connected';
    }
    
    return 'error';
  }

  private getMessageType(waType: string): 'text' | 'image' | 'video' | 'audio' | 'document' {
    switch (waType) {
      case 'image': return 'image';
      case 'video': return 'video'; 
      case 'audio': case 'ptt': return 'audio';
      case 'document': return 'document';
      default: return 'text';
    }
  }

  private async saveMedia(integrationId: number, media: MessageMedia, messageId: string): Promise<string> {
    const mediaDir = path.join(process.cwd(), 'uploads', 'whatsapp', 'media', `integration_${integrationId}`);
    
    if (!fs.existsSync(mediaDir)) {
      fs.mkdirSync(mediaDir, { recursive: true });
    }

    const extension = media.mimetype.split('/')[1] || 'bin';
    const filename = `${messageId}.${extension}`;
    const filepath = path.join(mediaDir, filename);
    
    fs.writeFileSync(filepath, media.data, 'base64');
    
    return `/uploads/whatsapp/media/integration_${integrationId}/${filename}`;
  }

  // Cleanup method for graceful shutdown
  async cleanup(): Promise<void> {
    console.log('🧹 Cleaning up WhatsApp Web services...');
    
    const disconnectPromises = Array.from(this.clients.keys()).map(integrationId => 
      this.disconnectIntegration(integrationId)
    );
    
    await Promise.allSettled(disconnectPromises);
    this.removeAllListeners();
  }
}

// Export singleton instance
export const whatsappWebService = new WhatsAppWebService();

// Graceful shutdown
process.on('SIGINT', async () => {
  await whatsappWebService.cleanup();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await whatsappWebService.cleanup();
  process.exit(0);
});
import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { parse } from 'url';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: number;
  isAlive?: boolean;
}

interface WebSocketMessage {
  type: string;
  payload: any;
}

class WebSocketService {
  private wss: WebSocketServer | null = null;
  private clients: Map<number, Set<AuthenticatedWebSocket>> = new Map();

  initialize(server: Server) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws',
      verifyClient: (info, callback) => {
        // We'll authenticate after connection is established
        callback(true);
      }
    });

    this.wss.on('connection', (ws: AuthenticatedWebSocket, request) => {
      console.log('🔌 New WebSocket connection attempt');
      ws.isAlive = true;

      // Handle ping/pong for connection health check
      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', async (data) => {
        try {
          const message: WebSocketMessage = JSON.parse(data.toString());
          await this.handleMessage(ws, message);
        } catch (error) {
          console.error('❌ Error parsing WebSocket message:', error);
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        if (ws.userId) {
          this.removeClient(ws.userId, ws);
          console.log(`🔌 WebSocket disconnected for user ${ws.userId}`);
        }
      });

      ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error);
      });
    });

    // Heartbeat to detect dead connections
    const heartbeat = setInterval(() => {
      this.wss?.clients.forEach((ws: AuthenticatedWebSocket) => {
        if (ws.isAlive === false) {
          if (ws.userId) {
            this.removeClient(ws.userId, ws);
          }
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000); // Check every 30 seconds

    this.wss.on('close', () => {
      clearInterval(heartbeat);
    });

    console.log('✅ WebSocket service initialized on /ws');
  }

  private async handleMessage(ws: AuthenticatedWebSocket, message: WebSocketMessage) {
    switch (message.type) {
      case 'auth':
        await this.handleAuth(ws, message.payload);
        break;
      case 'ping':
        this.send(ws, { type: 'pong' });
        break;
      default:
        console.warn(`⚠️  Unknown message type: ${message.type}`);
    }
  }

  private async handleAuth(ws: AuthenticatedWebSocket, payload: any) {
    try {
      const { userId } = payload;
      
      if (!userId || typeof userId !== 'number') {
        this.sendError(ws, 'Invalid authentication data');
        return;
      }

      // Authenticate and register client
      ws.userId = userId;
      this.addClient(userId, ws);

      this.send(ws, {
        type: 'auth_success',
        payload: { userId }
      });

      console.log(`✅ WebSocket authenticated for user ${userId}`);
    } catch (error) {
      console.error('❌ WebSocket auth error:', error);
      this.sendError(ws, 'Authentication failed');
    }
  }

  private addClient(userId: number, ws: AuthenticatedWebSocket) {
    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }
    this.clients.get(userId)!.add(ws);
  }

  private removeClient(userId: number, ws: AuthenticatedWebSocket) {
    const userClients = this.clients.get(userId);
    if (userClients) {
      userClients.delete(ws);
      if (userClients.size === 0) {
        this.clients.delete(userId);
      }
    }
  }

  // Send message to specific user (all their connected clients)
  sendToUser(userId: number, message: WebSocketMessage) {
    const userClients = this.clients.get(userId);
    if (userClients) {
      userClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          this.send(client, message);
        }
      });
    }
  }

  // Send message to multiple users
  sendToUsers(userIds: number[], message: WebSocketMessage) {
    userIds.forEach(userId => this.sendToUser(userId, message));
  }

  // Broadcast to all connected clients
  broadcast(message: WebSocketMessage) {
    this.wss?.clients.forEach((client: AuthenticatedWebSocket) => {
      if (client.readyState === WebSocket.OPEN && client.userId) {
        this.send(client, message);
      }
    });
  }

  // Helper to send JSON messages
  private send(ws: WebSocket, message: WebSocketMessage) {
    try {
      ws.send(JSON.stringify(message));
    } catch (error) {
      console.error('❌ Error sending WebSocket message:', error);
    }
  }

  private sendError(ws: WebSocket, error: string) {
    this.send(ws, {
      type: 'error',
      payload: { error }
    });
  }

  // Notify new message to user
  notifyNewMessage(userId: number, message: any) {
    this.sendToUser(userId, {
      type: 'new_message',
      payload: message
    });
  }

  // Notify message status update
  notifyMessageStatus(userId: number, messageId: number, status: string) {
    this.sendToUser(userId, {
      type: 'message_status',
      payload: { messageId, status }
    });
  }

  // Notify new conversation
  notifyNewConversation(userId: number, conversation: any) {
    this.sendToUser(userId, {
      type: 'new_conversation',
      payload: conversation
    });
  }

  // Notify conversation update
  notifyConversationUpdate(userId: number, conversationId: number, updates: any) {
    this.sendToUser(userId, {
      type: 'conversation_update',
      payload: { conversationId, updates }
    });
  }
}

export const websocketService = new WebSocketService();

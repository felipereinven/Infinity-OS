import { EventEmitter } from 'events';
import type { Response } from 'express';

interface SSEClient {
  id: string;
  userId: number;
  response: Response;
  lastEventId?: string;
  connectedAt: Date;
}

export interface SSEEvent {
  type: 'message_created' | 'conversation_updated' | 'sync_progress' | 'sync_complete' | 'sync_error' | 'connection_status';
  data: any;
  id?: string;
  userId?: number; // Target specific user
  integrationId?: number; // Target specific integration
}

class SSEEventManager extends EventEmitter {
  private clients: Map<string, SSEClient> = new Map();
  private static instance: SSEEventManager;

  constructor() {
    super();
    this.setupCleanup();
  }

  static getInstance(): SSEEventManager {
    if (!SSEEventManager.instance) {
      SSEEventManager.instance = new SSEEventManager();
    }
    return SSEEventManager.instance;
  }

  // Add new SSE client connection
  addClient(userId: number, response: Response, lastEventId?: string): string {
    const clientId = `${userId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Set SSE headers
    response.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
      'X-Accel-Buffering': 'no', // Disable nginx buffering
    });

    // Send initial connection event
    this.sendToClient(response, {
      type: 'connection_status',
      data: { 
        status: 'connected', 
        clientId,
        timestamp: new Date().toISOString() 
      },
      id: `conn-${Date.now()}`
    });

    const client: SSEClient = {
      id: clientId,
      userId,
      response,
      lastEventId,
      connectedAt: new Date()
    };

    this.clients.set(clientId, client);
    console.log(`📡 SSE client ${clientId} connected for user ${userId}. Total clients: ${this.clients.size}`);

    // Handle client disconnect
    response.on('close', () => {
      this.removeClient(clientId);
    });

    response.on('error', (error) => {
      console.error(`SSE client ${clientId} error:`, error);
      this.removeClient(clientId);
    });

    return clientId;
  }

  // Remove SSE client
  removeClient(clientId: string): void {
    const client = this.clients.get(clientId);
    if (client) {
      console.log(`📡 SSE client ${clientId} disconnected for user ${client.userId}. Total clients: ${this.clients.size - 1}`);
      try {
        if (!client.response.destroyed) {
          client.response.end();
        }
      } catch (error) {
        // Ignore errors when closing already closed connections
      }
      this.clients.delete(clientId);
    }
  }

  // Send event to specific client
  private sendToClient(response: Response, event: SSEEvent): boolean {
    try {
      if (response.destroyed || !response.writable) {
        return false;
      }

      const eventId = event.id || `${event.type}-${Date.now()}`;
      const eventData = JSON.stringify(event.data);
      
      const sseMessage = [
        `id: ${eventId}`,
        `event: ${event.type}`,
        `data: ${eventData}`,
        '',
        ''
      ].join('\n');

      response.write(sseMessage);
      return true;
    } catch (error) {
      console.error('Error sending SSE message:', error);
      return false;
    }
  }

  // Broadcast event to all clients of a specific user
  sendToUser(userId: number, event: SSEEvent): void {
    const userClients = Array.from(this.clients.values()).filter(client => client.userId === userId);
    
    if (userClients.length === 0) {
      console.log(`📡 No SSE clients connected for user ${userId}, event ${event.type} not sent`);
      return;
    }

    let successCount = 0;
    const failedClients: string[] = [];

    for (const client of userClients) {
      const success = this.sendToClient(client.response, event);
      if (success) {
        successCount++;
      } else {
        failedClients.push(client.id);
      }
    }

    // Clean up failed clients
    failedClients.forEach(clientId => this.removeClient(clientId));

    console.log(`📡 Sent ${event.type} event to ${successCount}/${userClients.length} clients for user ${userId}`);
  }

  // Broadcast event to all clients
  broadcast(event: SSEEvent): void {
    const allClients = Array.from(this.clients.values());
    
    if (allClients.length === 0) {
      console.log(`📡 No SSE clients connected, broadcast event ${event.type} not sent`);
      return;
    }

    let successCount = 0;
    const failedClients: string[] = [];

    for (const client of allClients) {
      const success = this.sendToClient(client.response, event);
      if (success) {
        successCount++;
      } else {
        failedClients.push(client.id);
      }
    }

    // Clean up failed clients
    failedClients.forEach(clientId => this.removeClient(clientId));

    console.log(`📡 Broadcast ${event.type} event to ${successCount}/${allClients.length} clients`);
  }

  // Send event with optional targeting
  sendEvent(event: SSEEvent): void {
    if (event.userId) {
      this.sendToUser(event.userId, event);
    } else {
      this.broadcast(event);
    }
  }

  // Get connection statistics
  getStats(): { totalClients: number; clientsByUser: Record<number, number> } {
    const clientsByUser: Record<number, number> = {};
    
    for (const client of Array.from(this.clients.values())) {
      clientsByUser[client.userId] = (clientsByUser[client.userId] || 0) + 1;
    }

    return {
      totalClients: this.clients.size,
      clientsByUser
    };
  }

  // Cleanup dead connections periodically
  private setupCleanup(): void {
    setInterval(() => {
      const deadClients: string[] = [];
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

      for (const [clientId, client] of Array.from(this.clients.entries())) {
        // Check if connection is still alive by trying to write a heartbeat
        if (client.response.destroyed || !client.response.writable) {
          deadClients.push(clientId);
        } else {
          // Send heartbeat to old connections
          if (client.connectedAt < fiveMinutesAgo) {
            const heartbeatSent = this.sendToClient(client.response, {
              type: 'connection_status',
              data: { status: 'heartbeat', timestamp: new Date().toISOString() },
              id: `heartbeat-${Date.now()}`
            });
            
            if (!heartbeatSent) {
              deadClients.push(clientId);
            }
          }
        }
      }

      // Clean up dead connections
      deadClients.forEach(clientId => this.removeClient(clientId));

      if (deadClients.length > 0) {
        console.log(`🧹 Cleaned up ${deadClients.length} dead SSE connections`);
      }
    }, 30000); // Run every 30 seconds
  }
}

export const sseEventManager = SSEEventManager.getInstance();
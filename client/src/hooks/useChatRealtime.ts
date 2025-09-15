import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface SSEEvent {
  type: 'message_created' | 'conversation_updated' | 'sync_progress' | 'sync_complete' | 'sync_error' | 'connection_status';
  data: any;
  id?: string;
}

interface SyncProgress {
  status: 'started' | 'in_progress' | 'completed' | 'error';
  progress?: {
    totalChats: number;
    processedChats: number;
    totalMessages: number;
    processedMessages: number;
    errors: number;
  };
  message?: string;
  integrationId?: number;
  totalTime?: number;
  elapsed?: number;
  performanceStats?: {
    messagesPerSecond: string;
    chatsPerSecond: string;
  };
}

interface ChatRealtimeStatus {
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  syncStatus: 'idle' | 'syncing' | 'completed' | 'error';
  lastSync?: Date;
  syncProgress?: SyncProgress;
  error?: string;
}

export function useChatRealtime() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const eventSourceRef = useRef<EventSource | null>(null);
  const [status, setStatus] = useState<ChatRealtimeStatus>({
    isConnected: false,
    connectionStatus: 'disconnected',
    syncStatus: 'idle'
  });

  const connectToSSE = () => {
    try {
      // Close existing connection if any
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      console.log('🔗 Connecting to real-time chat updates via SSE...');
      setStatus(prev => ({ ...prev, connectionStatus: 'connecting' }));

      const eventSource = new EventSource('/api/sse/events', {
        withCredentials: true
      });

      eventSource.onopen = () => {
        console.log('✅ SSE connection established for chat updates');
        setStatus(prev => ({ 
          ...prev, 
          isConnected: true, 
          connectionStatus: 'connected',
          error: undefined
        }));
      };

      eventSource.onerror = (error) => {
        console.error('❌ SSE connection error:', error);
        setStatus(prev => ({ 
          ...prev, 
          isConnected: false, 
          connectionStatus: 'error',
          error: 'Connection lost'
        }));

        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
          if (eventSourceRef.current === eventSource) {
            console.log('🔄 Attempting to reconnect to SSE...');
            connectToSSE();
          }
        }, 5000);
      };

      // Handle different event types
      eventSource.addEventListener('message_created', (event) => {
        try {
          const payload = JSON.parse(event.data);
          console.log('📨 Real-time message received:', payload);
          
          // Invalidate and refetch conversations and messages
          queryClient.invalidateQueries({ queryKey: ["/api/crm/conversations"] });
          if (payload.conversation?.id) {
            queryClient.invalidateQueries({ 
              queryKey: ["/api/crm/conversations", payload.conversation.id] 
            });
          }
          
        } catch (error) {
          console.error('Error processing message_created event:', error);
        }
      });

      eventSource.addEventListener('sync_progress', (event) => {
        try {
          const syncData = JSON.parse(event.data) as SyncProgress;
          console.log('📊 Sync progress update:', syncData);
          
          setStatus(prev => ({
            ...prev,
            syncStatus: syncData.status === 'started' ? 'syncing' : 
                      syncData.status === 'in_progress' ? 'syncing' :
                      syncData.status === 'completed' ? 'completed' : 'error',
            syncProgress: syncData,
            lastSync: syncData.status === 'completed' ? new Date() : prev.lastSync
          }));

          // Show progress toast for major milestones
          if (syncData.status === 'started') {
            toast({
              title: "Sincronización automática iniciada",
              description: syncData.message || "Importando chats históricos...",
              duration: 3000,
            });
          }
          
        } catch (error) {
          console.error('Error processing sync_progress event:', error);
        }
      });

      eventSource.addEventListener('sync_complete', (event) => {
        try {
          const syncData = JSON.parse(event.data) as SyncProgress;
          console.log('✅ Sync completed:', syncData);
          
          setStatus(prev => ({
            ...prev,
            syncStatus: 'completed',
            syncProgress: syncData,
            lastSync: new Date()
          }));

          // Invalidate all conversation queries to refresh UI with new data
          queryClient.invalidateQueries({ queryKey: ["/api/crm/conversations"] });
          queryClient.invalidateQueries({ queryKey: ["/api/crm/chat-integrations"] });

          toast({
            title: "✅ Sincronización completada",
            description: syncData.message || "Todos los chats han sido importados exitosamente",
            duration: 5000,
          });
          
        } catch (error) {
          console.error('Error processing sync_complete event:', error);
        }
      });

      eventSource.addEventListener('sync_error', (event) => {
        try {
          const errorData = JSON.parse(event.data);
          console.error('❌ Sync error:', errorData);
          
          setStatus(prev => ({
            ...prev,
            syncStatus: 'error',
            error: errorData.error || 'Sync failed'
          }));

          toast({
            title: "Error en sincronización",
            description: errorData.message || "Error durante la importación de chats",
            variant: "destructive",
            duration: 8000,
          });
          
        } catch (error) {
          console.error('Error processing sync_error event:', error);
        }
      });

      eventSource.addEventListener('connection_status', (event) => {
        try {
          const statusData = JSON.parse(event.data);
          console.log('🔗 Connection status update:', statusData);
          
          // Update connection status without overriding sync status
          if (statusData.status === 'connected' || statusData.status === 'heartbeat') {
            setStatus(prev => ({ 
              ...prev, 
              isConnected: true, 
              connectionStatus: 'connected',
              error: undefined
            }));
          }
          
        } catch (error) {
          console.error('Error processing connection_status event:', error);
        }
      });

      eventSourceRef.current = eventSource;

    } catch (error) {
      console.error('Error establishing SSE connection:', error);
      setStatus(prev => ({ 
        ...prev, 
        connectionStatus: 'error', 
        error: error instanceof Error ? error.message : 'Connection failed'
      }));
    }
  };

  useEffect(() => {
    // Connect when hook is mounted
    connectToSSE();

    // Cleanup on unmount
    return () => {
      if (eventSourceRef.current) {
        console.log('🔌 Closing SSE connection');
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  const reconnect = () => {
    console.log('🔄 Manual SSE reconnection requested');
    connectToSSE();
  };

  // Get user-friendly status messages
  const getStatusMessage = (): string => {
    if (!status.isConnected) {
      return 'Conectando...';
    }
    
    switch (status.syncStatus) {
      case 'syncing':
        if (status.syncProgress?.progress) {
          const { processedChats, totalChats, processedMessages } = status.syncProgress.progress;
          return `Sincronizando... ${processedChats}/${totalChats} chats, ${processedMessages} mensajes`;
        }
        return 'Sincronizando chats históricos...';
      case 'completed':
        return 'Sincronización completada ✅';
      case 'error':
        return `Error: ${status.error || 'Error desconocido'}`;
      default:
        return 'Conectado ✅';
    }
  };

  const getProgressPercentage = (): number => {
    if (!status.syncProgress?.progress) return 0;
    const { processedChats, totalChats } = status.syncProgress.progress;
    return totalChats > 0 ? (processedChats / totalChats) * 100 : 0;
  };

  return {
    status,
    isConnected: status.isConnected,
    isSyncing: status.syncStatus === 'syncing',
    isCompleted: status.syncStatus === 'completed',
    hasError: status.syncStatus === 'error' || status.connectionStatus === 'error',
    statusMessage: getStatusMessage(),
    progressPercentage: getProgressPercentage(),
    syncProgress: status.syncProgress,
    reconnect,
    
    // Helper methods for UI components
    getStatusColor: () => {
      if (status.syncStatus === 'error' || status.connectionStatus === 'error') return 'text-red-500';
      if (status.syncStatus === 'syncing') return 'text-blue-500';
      if (status.syncStatus === 'completed') return 'text-green-500';
      return 'text-gray-500';
    },
    
    getStatusIcon: () => {
      if (status.syncStatus === 'error' || status.connectionStatus === 'error') return '❌';
      if (status.syncStatus === 'syncing') return '🔄';
      if (status.syncStatus === 'completed') return '✅';
      if (status.isConnected) return '🟢';
      return '🔶';
    }
  };
}
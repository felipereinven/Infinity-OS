import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface WebSocketMessage {
  type: string;
  payload: any;
}

interface WebSocketContextValue {
  isConnected: boolean;
  send: (message: WebSocketMessage) => void;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Get current user
  const { data: user } = useQuery({
    queryKey: ['/api/user/current'],
    retry: false,
  });

  useEffect(() => {
    if (!user?.id) return;

    const connect = () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        return;
      }

      // Clear any existing reconnect timeout
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }

      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}/ws`;
        
        console.log('🔌 Connecting to WebSocket:', wsUrl);
        
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('✅ WebSocket connected');
          setIsConnected(true);
          reconnectAttemptsRef.current = 0;
          
          ws.send(JSON.stringify({
            type: 'auth',
            payload: { userId: user.id }
          }));
        };

        ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);
            
            if (message.type === 'auth_success') {
              console.log('✅ WebSocket authenticated');
              return;
            }
            
            if (message.type === 'error') {
              console.error('❌ WebSocket error:', message.payload);
              return;
            }
            
            // Handle different message types
            handleMessage(message);
          } catch (error) {
            console.error('❌ Error parsing WebSocket message:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('❌ WebSocket error:', error);
        };

        ws.onclose = () => {
          console.log('🔌 WebSocket disconnected');
          setIsConnected(false);
          wsRef.current = null;
          
          // Attempt to reconnect with exponential backoff
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          console.log(`🔄 Reconnecting in ${delay}ms...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current += 1;
            connect();
          }, delay);
        };
      } catch (error) {
        console.error('❌ Error creating WebSocket:', error);
      }
    };

    const handleMessage = (message: WebSocketMessage) => {
      switch (message.type) {
        case 'new_message':
          handleNewMessage(message.payload);
          break;
        case 'message_status':
          queryClient.invalidateQueries({ 
            queryKey: ['/api/messaging/conversations'],
            refetchType: 'all' 
          });
          break;
        case 'new_conversation':
          queryClient.invalidateQueries({ queryKey: ['/api/messaging/conversations'] });
          toast({
            title: 'Nueva conversación',
            description: `Conversación iniciada con ${message.payload.contactName || message.payload.contactPhone || 'Unknown'}`,
          });
          break;
        case 'conversation_update':
          queryClient.invalidateQueries({ queryKey: ['/api/messaging/conversations'] });
          if (message.payload.conversationId) {
            queryClient.invalidateQueries({ 
              queryKey: [`/api/messaging/conversations/${message.payload.conversationId}`] 
            });
          }
          break;
        default:
          console.log('📨 Unknown message type:', message.type);
      }
    };

    const handleNewMessage = (payload: any) => {
      console.log('📨 New message received:', payload);
      
      const conversationId = payload.conversation?.id || payload.conversationId;
      
      queryClient.invalidateQueries({ queryKey: ['/api/messaging/conversations'] });
      
      if (conversationId) {
        queryClient.invalidateQueries({ 
          queryKey: [`/api/messaging/conversations/${conversationId}/messages`] 
        });
        queryClient.invalidateQueries({ 
          queryKey: [`/api/messaging/conversations/${conversationId}`] 
        });
      }
      
      if (payload.direction === 'inbound') {
        const contactName = payload.conversation?.contactName || payload.senderName || 'Unknown';
        const content = payload.content || '[Media]';
        
        toast({
          title: `Nuevo mensaje de ${contactName}`,
          description: content.substring(0, 100),
        });
        
        try {
          const audio = new Audio('/notification.mp3');
          audio.volume = 0.5;
          audio.play().catch(() => {});
        } catch (error) {}
      }
    };

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      
      setIsConnected(false);
    };
  }, [user?.id, queryClient, toast]);

  const send = (message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('⚠️ WebSocket not connected, cannot send message');
    }
  };

  return (
    <WebSocketContext.Provider value={{ isConnected, send }}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocketContext() {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocketContext must be used within WebSocketProvider');
  }
  return context;
}

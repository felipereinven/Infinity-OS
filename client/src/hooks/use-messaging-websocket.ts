import { useCallback } from 'react';
import { useWebSocket } from './use-websocket';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from './use-toast';

export function useMessagingWebSocket() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleNewMessage = useCallback((payload: any) => {
    console.log('📨 New message received:', payload);
    
    const conversationId = payload.conversation?.id || payload.conversationId;
    
    // Invalidate conversations list to update preview and unread count
    queryClient.invalidateQueries({ queryKey: ['/api/messaging/conversations'] });
    
    // Update messages cache if conversation is open
    if (conversationId) {
      queryClient.invalidateQueries({ 
        queryKey: [`/api/messaging/conversations/${conversationId}/messages`] 
      });
      
      // Also invalidate the specific conversation
      queryClient.invalidateQueries({ 
        queryKey: [`/api/messaging/conversations/${conversationId}`] 
      });
    }
    
    // Show notification for incoming messages
    if (payload.direction === 'inbound') {
      const contactName = payload.conversation?.contactName || payload.senderName || 'Unknown';
      const content = payload.content || '[Media]';
      
      toast({
        title: `Nuevo mensaje de ${contactName}`,
        description: content.substring(0, 100),
      });
      
      // Play notification sound (optional)
      try {
        const audio = new Audio('/notification.mp3');
        audio.volume = 0.5;
        audio.play().catch(() => {
          // Ignore autoplay errors
        });
      } catch (error) {
        // Ignore audio errors
      }
    }
  }, [queryClient, toast]);

  const handleMessageStatus = useCallback((payload: any) => {
    console.log('✅ Message status update:', payload);
    
    // Update message status in cache
    // We invalidate all message queries that might contain this message
    queryClient.invalidateQueries({ 
      queryKey: ['/api/messaging/conversations'],
      refetchType: 'all' 
    });
  }, [queryClient]);

  const handleNewConversation = useCallback((payload: any) => {
    console.log('📝 New conversation:', payload);
    
    // Invalidate conversations list to show new conversation
    queryClient.invalidateQueries({ queryKey: ['/api/messaging/conversations'] });
    
    const contactName = payload.contactName || payload.contactPhone || 'Unknown';
    toast({
      title: 'Nueva conversación',
      description: `Conversación iniciada con ${contactName}`,
    });
  }, [queryClient, toast]);

  const handleConversationUpdate = useCallback((payload: any) => {
    console.log('🔄 Conversation update:', payload);
    
    const { conversationId } = payload;
    
    // Invalidate conversations list to update preview
    queryClient.invalidateQueries({ queryKey: ['/api/messaging/conversations'] });
    
    // Update specific conversation if needed
    if (conversationId) {
      queryClient.invalidateQueries({ 
        queryKey: [`/api/messaging/conversations/${conversationId}`] 
      });
    }
  }, [queryClient]);

  const { isConnected, send, disconnect} = useWebSocket({
    onMessage: useCallback((message: { type: string; payload: any }) => {
      switch (message.type) {
        case 'new_message':
          handleNewMessage(message.payload);
          break;
        case 'message_status':
          handleMessageStatus(message.payload);
          break;
        case 'new_conversation':
          handleNewConversation(message.payload);
          break;
        case 'conversation_update':
          handleConversationUpdate(message.payload);
          break;
        default:
          console.log('📨 Unknown message type:', message.type);
      }
    }, [handleNewMessage, handleMessageStatus, handleNewConversation, handleConversationUpdate]),
    onConnect: useCallback(() => {
      console.log('✅ Messaging WebSocket connected');
    }, []),
    onDisconnect: useCallback(() => {
      console.log('🔌 Messaging WebSocket disconnected');
    }, []),
    onError: useCallback((error: Event) => {
      console.error('❌ Messaging WebSocket error:', error);
    }, [])
  });

  return {
    isConnected,
    send,
    disconnect
  };
}

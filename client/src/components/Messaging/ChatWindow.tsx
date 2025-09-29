import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Send, X, Phone, User, MoreVertical, Paperclip } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ChatWindowProps {
  conversationId: number;
  onClose: () => void;
}

interface Message {
  id: number;
  content: string;
  direction: 'inbound' | 'outbound';
  status: 'sent' | 'delivered' | 'read';
  sentAt: string;
  messageType: string;
  senderName?: string;
  senderPhone?: string;
}

interface Conversation {
  id: number;
  integrationId: number;
  contactName: string;
  contactPhone: string;
  contactAvatar?: string;
  integration?: {
    id: number;
    platform: {
      name: string;
      displayName: string;
      color: string;
    };
  };
  messages: Message[];
}

export default function ChatWindow({ conversationId, onClose }: ChatWindowProps) {
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Fetch conversation with messages
  const { data: conversation, isLoading } = useQuery<Conversation>({
    queryKey: ["/api/messaging/conversations", conversationId],
    queryFn: async () => {
      return apiRequest(`/api/messaging/conversations/${conversationId}`);
    },
    enabled: !!conversationId,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!conversation) throw new Error("No conversation");
      
      // First get the integration for this conversation
      const integrationId = conversation.integrationId;
      
      return apiRequest(`/api/messaging/whatsapp-qr/${integrationId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: conversation.contactPhone,
          content: content.trim()
        }),
      });
    },
    onSuccess: () => {
      setNewMessage("");
      // Refresh conversation to get new message
      queryClient.invalidateQueries(["/api/messaging/conversations", conversationId]);
      queryClient.invalidateQueries(["/api/messaging/conversations"]);
      toast({
        title: "Mensaje enviado",
        description: "Tu mensaje ha sido enviado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al enviar mensaje",
        description: error.message || "No se pudo enviar el mensaje",
        variant: "destructive",
      });
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(newMessage);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando conversación...</p>
        </div>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-muted-foreground">Conversación no encontrada</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-800">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="h-10 w-10">
              <AvatarImage src={conversation.contactAvatar} />
              <AvatarFallback className="bg-primary-100 text-primary-700">
                {conversation.contactName 
                  ? conversation.contactName.charAt(0).toUpperCase()
                  : <User className="h-5 w-5" />
                }
              </AvatarFallback>
            </Avatar>
            {/* Platform indicator */}
            <div 
              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border border-white dark:border-gray-800 flex items-center justify-center text-white text-xs font-bold"
              style={{ backgroundColor: conversation.integration?.platform?.color || '#6B7280' }}
            >
              {(conversation.integration?.platform?.name === 'whatsapp_qr') ? 'W' : 'T'}
            </div>
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {conversation.contactName || conversation.contactPhone}
            </h2>
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground">
                {conversation.contactPhone}
              </p>
              <Badge variant="secondary" className="text-xs">
                {conversation.integration?.platform?.displayName || 'Unknown'}
              </Badge>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" data-testid="button-call">
            <Phone className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" data-testid="button-options">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Ver perfil</DropdownMenuItem>
              <DropdownMenuItem>Silenciar notificaciones</DropdownMenuItem>
              <DropdownMenuItem>Archivar conversación</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-chat">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {conversation.messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-muted-foreground">No hay mensajes en esta conversación</p>
              <p className="text-sm text-muted-foreground mt-1">Envía un mensaje para comenzar</p>
            </div>
          </div>
        ) : (
          conversation.messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex",
                message.direction === "outbound" ? "justify-end" : "justify-start"
              )}
              data-testid={`message-${message.id}`}
            >
              <div
                className={cn(
                  "max-w-xs lg:max-w-md px-4 py-2 rounded-lg",
                  message.direction === "outbound"
                    ? "bg-primary-500 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white"
                )}
              >
                <p className="text-sm">{message.content}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs opacity-70">
                    {formatDistanceToNow(new Date(message.sentAt), { 
                      addSuffix: true, 
                      locale: es 
                    })}
                  </span>
                  {message.direction === "outbound" && (
                    <span className="text-xs opacity-70">
                      {message.status === "read" ? "Leído" :
                       message.status === "delivered" ? "Entregado" : "Enviado"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <div className="p-4 border-t bg-white dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" data-testid="button-attach">
            <Paperclip className="h-4 w-4" />
          </Button>
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Escribe un mensaje..."
            className="flex-1"
            disabled={sendMessageMutation.isPending}
            data-testid="input-message"
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!newMessage.trim() || sendMessageMutation.isPending}
            size="sm"
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Send, X, Phone, User, MoreVertical, Paperclip, UserPlus, Building2, Search, AlertCircle, RefreshCw, Image as ImageIcon, Video, Mic, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  mediaUrl?: string | null;
  mediaMimeType?: string | null;
}

interface Conversation {
  id: number;
  integrationId: number;
  contactName: string;
  contactPhone: string;
  contactAvatar?: string;
  clientId?: number;
  client?: {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
  };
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
  const [showClientSearch, setShowClientSearch] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Fetch conversation with messages
  const { data: conversation, isLoading } = useQuery<Conversation>({
    queryKey: ["/api/messaging/conversations", conversationId],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/messaging/conversations/${conversationId}`);
      if (!response.ok) {
        throw new Error(`Failed to load conversation: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!conversationId,
  });

  // Fetch integration status for validation
  const { data: integrationStatus, isLoading: integrationStatusLoading } = useQuery({
    queryKey: ["/api/messaging/integrations", conversation?.integrationId, "status"],
    queryFn: async () => {
      if (!conversation?.integrationId) return null;
      const response = await apiRequest("GET", `/api/messaging/integrations/${conversation.integrationId}/status`);
      if (!response.ok) {
        return null; // Return null instead of throwing error
      }
      return response.json();
    },
    enabled: !!conversation?.integrationId,
    retry: false,
  });

  // Search clients query
  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ["/api/clients/search", clientSearchQuery],
    queryFn: async () => {
      if (!clientSearchQuery.trim()) return [];
      const response = await apiRequest("GET", `/api/clients/search?q=${encodeURIComponent(clientSearchQuery.trim())}`);
      return response.json();
    },
    enabled: !!clientSearchQuery.trim(),
  });

  // Link conversation to client mutation
  const linkClientMutation = useMutation({
    mutationFn: async (clientId: number) => {
      const response = await apiRequest("PATCH", `/api/messaging/conversations/${conversationId}/link-client`, { clientId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messaging/conversations", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messaging/conversations"] });
      setShowClientSearch(false);
      setClientSearchQuery("");
      toast({
        title: "Cliente vinculado",
        description: "La conversación se ha vinculado al cliente correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al vincular cliente",
        description: error.message || "No se pudo vincular la conversación al cliente",
        variant: "destructive",
      });
    },
  });

  // Unlink conversation from client mutation
  const unlinkClientMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PATCH", `/api/messaging/conversations/${conversationId}/unlink-client`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messaging/conversations", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messaging/conversations"] });
      toast({
        title: "Cliente desvinculado",
        description: "La conversación se ha desvinculado del cliente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al desvincular cliente",
        description: error.message || "No se pudo desvincular la conversación del cliente",
        variant: "destructive",
      });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!conversation) {
        throw new Error("No se encontró la conversación");
      }
      
      const integrationId = conversation.integrationId;
      const platformName = conversation.integration?.platform?.name;
      
      // Validate required fields - let backend handle integration status
      if (!integrationId) {
        throw new Error("ID de integración no encontrado");
      }
      
      if (!platformName) {
        throw new Error("Plataforma no identificada");
      }
      
      if (!conversation.contactPhone) {
        throw new Error("Información de contacto no disponible");
      }
      
      // Determine the correct API endpoint based on platform
      let endpoint: string;
      let body: any;
      
      switch (platformName) {
        case 'whatsapp_qr':
          endpoint = `/api/messaging/whatsapp-qr/${integrationId}/send`;
          body = {
            to: conversation.contactPhone,
            content: content.trim()
          };
          break;
          
        case 'whatsapp_business':
          endpoint = `/api/messaging/whatsapp-business/${integrationId}/send`;
          body = {
            to: conversation.contactPhone,
            content: content.trim()
          };
          break;
          
        case 'telegram':
          endpoint = `/api/messaging/telegram/${integrationId}/send`;
          body = {
            chatId: conversation.contactPhone, // In Telegram this is the chat ID
            content: content.trim()
          };
          break;
          
        case 'instagram':
          endpoint = `/api/messaging/instagram/${integrationId}/send`;
          body = {
            recipientId: conversation.contactPhone, // Instagram user ID
            content: content.trim()
          };
          break;
          
        case 'facebook':
          endpoint = `/api/messaging/facebook/${integrationId}/send`;
          body = {
            recipientId: conversation.contactPhone, // Facebook Messenger user ID
            content: content.trim()
          };
          break;
          
        default:
          throw new Error(`Envío de mensajes no soportado para la plataforma: ${platformName}`);
      }
      
      const response = await apiRequest("POST", endpoint, body);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Error al enviar mensaje: ${response.statusText}`);
      }
      
      return response;
    },
    onSuccess: () => {
      setNewMessage("");
      // Refresh conversation to get new message
      queryClient.invalidateQueries({ queryKey: ["/api/messaging/conversations", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messaging/conversations"] });
      toast({
        title: "Mensaje enviado",
        description: "Tu mensaje ha sido enviado correctamente",
      });
    },
    onError: (error: any) => {
      const errorMessage = error.message || "No se pudo enviar el mensaje";
      
      // Check if error is due to disconnected integration
      if (errorMessage.includes("not connected") || errorMessage.includes("no está conectada") || errorMessage.includes("disconnected")) {
        toast({
          title: "Integración desconectada",
          description: "La integración no está conectada. Ve a configuraciones para reconectar.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error al enviar mensaje",
          description: errorMessage,
          variant: "destructive",
        });
      }
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages]);

  // Integration status for UI feedback only - don't block sending
  const isIntegrationConnected = integrationStatus?.isConnected === true;
  // Allow sending regardless of status check - backend will validate
  const canSendMessage = Boolean(newMessage.trim()) && !sendMessageMutation.isPending;

  // Get integration status message for user feedback
  const getIntegrationStatusMessage = () => {
    // Only show error if we have a status and it's not connected
    if (integrationStatus && !integrationStatus.isConnected) {
      return `${conversation?.integration?.platform?.displayName || 'La integración'} está desconectada. Estado: ${integrationStatus.status || 'desconocido'}`;
    }
    return null;
  };

  const handleSendMessage = () => {
    if (!canSendMessage) return;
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
              {(conversation.integration?.platform?.name === 'whatsapp_qr') ? 'W' :
               (conversation.integration?.platform?.name === 'whatsapp_business') ? 'W' :
               (conversation.integration?.platform?.name === 'telegram') ? 'T' :
               (conversation.integration?.platform?.name === 'instagram') ? 'I' :
               (conversation.integration?.platform?.name === 'facebook') ? 'F' : '?'}
            </div>
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {conversation.contactName || conversation.contactPhone}
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm text-muted-foreground">
                {conversation.contactPhone}
              </p>
              <div className="flex items-center gap-1">
                <Badge variant="secondary" className="text-xs">
                  {conversation.integration?.platform?.displayName || 'Unknown'}
                </Badge>
                {integrationStatusLoading && (
                  <div className="flex items-center gap-1">
                    <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Verificando...</span>
                  </div>
                )}
              </div>
              {conversation.client ? (
                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                  <Building2 className="h-3 w-3 mr-1" />
                  {conversation.client.firstName} {conversation.client.lastName}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs text-gray-500 border-gray-300">
                  <UserPlus className="h-3 w-3 mr-1" />
                  Sin vincular
                </Badge>
              )}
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
              {conversation.client ? (
                <>
                  <DropdownMenuItem>
                    <Building2 className="h-4 w-4 mr-2" />
                    Ver cliente en CRM
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => unlinkClientMutation.mutate()}
                    disabled={unlinkClientMutation.isPending}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Desvincular cliente
                  </DropdownMenuItem>
                </>
              ) : (
                <DropdownMenuItem onClick={() => setShowClientSearch(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Vincular con cliente
                </DropdownMenuItem>
              )}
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
        {(!conversation.messages || conversation.messages.length === 0) ? (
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
                {/* Render multimedia content */}
                {message.messageType === "image" && (
                  <div className="mb-2">
                    {message.mediaUrl ? (
                      <img src={message.mediaUrl} alt="Imagen" className="rounded max-w-full h-auto" />
                    ) : (
                      <div className="flex items-center gap-2 p-3 bg-white/10 rounded">
                        <ImageIcon className="h-5 w-5" />
                        <span className="text-sm">Imagen</span>
                      </div>
                    )}
                  </div>
                )}
                
                {message.messageType === "video" && (
                  <div className="mb-2">
                    {message.mediaUrl ? (
                      <video controls className="rounded max-w-full h-auto">
                        <source src={message.mediaUrl} type={message.mediaMimeType || "video/mp4"} />
                      </video>
                    ) : (
                      <div className="flex items-center gap-2 p-3 bg-white/10 rounded">
                        <Video className="h-5 w-5" />
                        <span className="text-sm">Video</span>
                      </div>
                    )}
                  </div>
                )}
                
                {message.messageType === "audio" && (
                  <div className="mb-2">
                    {message.mediaUrl ? (
                      <audio controls className="w-full">
                        <source src={message.mediaUrl} type={message.mediaMimeType || "audio/ogg"} />
                      </audio>
                    ) : (
                      <div className="flex items-center gap-2 p-3 bg-white/10 rounded">
                        <Mic className="h-5 w-5" />
                        <span className="text-sm">Audio</span>
                      </div>
                    )}
                  </div>
                )}

                {message.messageType === "document" && (
                  <div className="mb-2">
                    {message.mediaUrl ? (
                      <a href={message.mediaUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-3 bg-white/10 rounded hover:bg-white/20 transition">
                        <FileText className="h-5 w-5" />
                        <span className="text-sm">Documento</span>
                      </a>
                    ) : (
                      <div className="flex items-center gap-2 p-3 bg-white/10 rounded">
                        <FileText className="h-5 w-5" />
                        <span className="text-sm">Documento</span>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Text content (if exists) */}
                {message.content && !message.content.startsWith("[") && (
                  <p className="text-sm">{message.content}</p>
                )}
                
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

      {/* Integration status alert - non-blocking */}
      {integrationStatusLoading && (
        <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 border-t border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span className="text-sm">
              Verificando estado de la integración...
            </span>
          </div>
        </div>
      )}
      
      {!isIntegrationConnected && !integrationStatusLoading && integrationStatus && (
        <div className="px-4 py-2 bg-yellow-50 dark:bg-yellow-900/20 border-t border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">
              {getIntegrationStatusMessage() || "La integración no está disponible."} 
              Ve a configuraciones para reconectar.
            </span>
          </div>
        </div>
      )}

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
            disabled={!canSendMessage}
            size="sm"
            data-testid="button-send-message"
            title={
              !newMessage.trim()
                ? "Escribe un mensaje"
                : sendMessageMutation.isPending
                ? "Enviando..."
                : "Enviar mensaje"
            }
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Client Search Dialog */}
      <Dialog open={showClientSearch} onOpenChange={setShowClientSearch}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Vincular con cliente CRM</DialogTitle>
            <DialogDescription>
              Busca y vincula esta conversación con un cliente existente en tu CRM
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar cliente por nombre, email o teléfono..."
                value={clientSearchQuery}
                onChange={(e) => setClientSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-client-search"
              />
            </div>

            {isSearching && (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">Buscando clientes...</p>
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="max-h-60 overflow-y-auto space-y-2">
                {searchResults.map((client: any) => (
                  <div
                    key={client.id}
                    onClick={() => linkClientMutation.mutate(client.id)}
                    className="flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                    data-testid={`client-option-${client.id}`}
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-blue-100 text-blue-700">
                        {client.firstName ? client.firstName.charAt(0).toUpperCase() : 'C'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900 dark:text-white">
                        {client.firstName} {client.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {client.email || client.phone || 'Sin contacto'}
                      </p>
                    </div>
                    <Building2 className="h-4 w-4 text-blue-500" />
                  </div>
                ))}
              </div>
            )}

            {clientSearchQuery.trim() && !isSearching && searchResults.length === 0 && (
              <div className="text-center py-4">
                <User className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-muted-foreground">No se encontraron clientes</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Intenta con otro término de búsqueda
                </p>
              </div>
            )}

            {!clientSearchQuery.trim() && (
              <div className="text-center py-4">
                <Search className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-muted-foreground">
                  Escribe para buscar clientes en tu CRM
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
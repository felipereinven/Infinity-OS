import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MessageSquare, 
  Phone, 
  Send, 
  MoreVertical, 
  Search, 
  Filter,
  Settings,
  Plus,
  ExternalLink,
  Clock,
  CheckCheck,
  Check,
  Star,
  Archive,
  Tag,
  User,
  Building,
  MapPin,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

// Types
interface ChatPlatform {
  id: number;
  name: string;
  displayName: string;
  icon: string;
  isActive: boolean;
}

interface ChatIntegration {
  id: number;
  agencyUserId: number;
  platformId: number;
  isActive: boolean;
  syncStatus: string;
  phoneNumber?: string;
  createdAt: string;
}

interface Lead {
  id: number;
  name: string;
  email?: string;
  phone?: string;
}

interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
}

interface Conversation {
  id: number;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAvatarUrl?: string; // Add missing customerAvatarUrl property
  status: string;
  priority: string;
  lastMessageAt?: string;
  lastMessagePreview?: string;
  unreadCount: number;
  createdAt: string;
  platform: ChatPlatform;
  lead?: Lead;
  client?: Client;
}

interface Message {
  id: number;
  conversationId: number;
  type: string;
  content?: string;
  mediaUrl?: string;
  isFromCustomer: boolean;
  senderName?: string;
  isRead: boolean;
  createdAt: string;
}

interface QuickReply {
  id: number;
  title: string;
  content: string;
  category?: string;
  useCount: number;
}

export default function ChatInbox() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isQuickRepliesOpen, setIsQuickRepliesOpen] = useState(false);

  // Fetch chat platforms
  const { data: platforms = [] } = useQuery<ChatPlatform[]>({
    queryKey: ["/api/crm/chat-platforms"],
  });

  // Fetch integrations
  const { data: integrations = [] } = useQuery<ChatIntegration[]>({
    queryKey: ["/api/crm/chat-integrations"],
  });

  // Fetch conversations
  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/crm/conversations"],
  });

  // Fetch quick replies
  const { data: quickReplies = [] } = useQuery<QuickReply[]>({
    queryKey: ["/api/crm/quick-replies"],
  });

  // Fetch conversation details with messages
  const { data: conversationDetails, isLoading: messagesLoading } = useQuery<Conversation & { messages: Message[] }>({
    queryKey: ["/api/crm/conversations", selectedConversation?.id],
    enabled: !!selectedConversation,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: { content: string; type: string }) => {
      const response = await fetch(`/api/crm/conversations/${selectedConversation?.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messageData),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/crm/conversations", selectedConversation?.id] 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/conversations"] });
      setNewMessage("");
      toast({
        title: "Mensaje enviado",
        description: "Tu mensaje ha sido enviado correctamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje",
        variant: "destructive",
      });
    },
  });

  // Sync historical chats mutation  
  const syncHistoricalMutation = useMutation({
    mutationFn: async (integrationId: number) => {
      const response = await fetch(`/api/crm/chat-integrations/${integrationId}/sync-historical`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/chat-integrations"] });
      toast({
        title: "Sincronización completada",
        description: "Todos los chats históricos han sido importados exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error en sincronización",
        description: error.message || "No se pudieron sincronizar los chats históricos",
        variant: "destructive",
      });
    },
  });

  const handleSyncHistorical = () => {
    // Use the shared platform utility for robust WhatsApp identification
    const whatsappPlatformId = platforms?.find(p => p.name.toLowerCase() === 'whatsapp')?.id;
    const whatsappIntegration = whatsappPlatformId 
      ? integrations?.find(i => i.platformId === whatsappPlatformId)
      : null;
      
    if (whatsappIntegration) {
      console.log(`🚀 Starting historical sync for WhatsApp integration ${whatsappIntegration.id} (platform ID: ${whatsappPlatformId})`);
      syncHistoricalMutation.mutate(whatsappIntegration.id);
    } else {
      console.error(`❌ WhatsApp integration not found. Available platforms:`, platforms);
      console.error(`❌ Available integrations:`, integrations);
      toast({
        title: "Error",
        description: "No se encontró integración de WhatsApp activa",
        variant: "destructive",
      });
    }
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;

    sendMessageMutation.mutate({
      content: newMessage,
      type: "text",
    });
  };

  const handleQuickReply = (reply: QuickReply) => {
    setNewMessage(reply.content);
    setIsQuickRepliesOpen(false);
  };

  const filteredConversations = conversations.filter(conv => {
    const matchesSearch = !searchTerm || 
      conv.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.customerPhone?.includes(searchTerm) ||
      conv.lastMessagePreview?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || conv.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getPlatformIcon = (platformName: string) => {
    switch (platformName.toLowerCase()) {
      case "whatsapp": return "💬";
      case "instagram": return "📸";
      case "facebook": return "📘";
      case "tiktok": return "🎵";
      default: return "💬";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-red-500";
      case "high": return "bg-orange-500";
      case "normal": return "bg-blue-500";
      case "low": return "bg-gray-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-green-500";
      case "pending": return "bg-yellow-500";
      case "closed": return "bg-gray-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <div className="h-full flex overflow-hidden">
      {/* Sidebar - Conversations List */}
      <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold">Bandeja de Entrada</h1>
            <div className="flex space-x-2">
              <Button 
                size="sm" 
                variant="outline"
                onClick={handleSyncHistorical}
                disabled={syncHistoricalMutation.isPending}
                data-testid="button-sync-historical"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${syncHistoricalMutation.isPending ? 'animate-spin' : ''}`} />
                {syncHistoricalMutation.isPending ? 'Sincronizando...' : 'Sincronizar'}
              </Button>
              <Button size="sm" variant="outline" data-testid="button-configure">
                <Settings className="h-4 w-4 mr-2" />
                Configurar
              </Button>
            </div>
          </div>
          
          {/* Search and filters */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar conversaciones..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las conversaciones</SelectItem>
                <SelectItem value="open">Abiertas</SelectItem>
                <SelectItem value="pending">Pendientes</SelectItem>
                <SelectItem value="closed">Cerradas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <div className="text-lg font-bold">{conversations.length}</div>
              <div className="text-xs text-gray-500">Total</div>
            </div>
            <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <div className="text-lg font-bold text-green-600">
                {conversations.filter(c => c.status === "open").length}
              </div>
              <div className="text-xs text-gray-500">Abiertas</div>
            </div>
            <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
              <div className="text-lg font-bold text-red-600">
                {conversations.reduce((acc, c) => acc + c.unreadCount, 0)}
              </div>
              <div className="text-xs text-gray-500">No leídos</div>
            </div>
          </div>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1 h-0">
          {conversationsLoading ? (
            <div className="p-4 text-center">Cargando conversaciones...</div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No se encontraron conversaciones
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {filteredConversations.map((conversation) => (
                <Card 
                  key={conversation.id}
                  className={`cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800 ${
                    selectedConversation?.id === conversation.id ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200" : ""
                  }`}
                  onClick={() => setSelectedConversation(conversation)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-start space-x-3">
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={conversation.customerAvatarUrl || undefined} />
                          <AvatarFallback>
                            {conversation.customerName?.charAt(0) || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute -top-1 -right-1">
                          <span className="text-sm">
                            {getPlatformIcon(conversation.platform.name)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-medium truncate">
                            {conversation.customerName || conversation.customerPhone || "Usuario"}
                          </h4>
                          <div className="flex items-center space-x-1">
                            {conversation.unreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs">
                                {conversation.unreadCount}
                              </Badge>
                            )}
                            <div 
                              className={`w-2 h-2 rounded-full ${getPriorityColor(conversation.priority)}`}
                              title={`Prioridad: ${conversation.priority}`}
                            />
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2 mt-1">
                          <div 
                            className={`w-2 h-2 rounded-full ${getStatusColor(conversation.status)}`}
                          />
                          <span className="text-xs text-gray-500">
                            {conversation.platform.displayName}
                          </span>
                        </div>
                        
                        <p className="text-xs text-gray-500 truncate mt-1">
                          {conversation.lastMessagePreview || "Sin mensajes"}
                        </p>
                        
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-gray-400">
                            {conversation.lastMessageAt 
                              ? formatDistanceToNow(new Date(conversation.lastMessageAt), { 
                                  addSuffix: true, 
                                  locale: es 
                                })
                              : "Sin fecha"
                            }
                          </span>
                          
                          {conversation.lead && (
                            <Badge variant="secondary" className="text-xs">
                              Lead
                            </Badge>
                          )}
                          
                          {conversation.client && (
                            <Badge variant="outline" className="text-xs">
                              Cliente
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="border-b border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar>
                    <AvatarFallback>
                      {selectedConversation.customerName?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div>
                    <h2 className="font-semibold">
                      {selectedConversation.customerName || selectedConversation.customerPhone || "Usuario"}
                    </h2>
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <span>{getPlatformIcon(selectedConversation.platform.name)}</span>
                      <span>{selectedConversation.platform.displayName}</span>
                      {selectedConversation.customerPhone && (
                        <>
                          <span>•</span>
                          <span>{selectedConversation.customerPhone}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Badge className={getStatusColor(selectedConversation.status)}>
                    {selectedConversation.status}
                  </Badge>
                  <Button variant="outline" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <ScrollArea className="flex-1 p-4">
              {conversationDetails?.messages ? (
                <div className="space-y-4">
                  {conversationDetails.messages
                    .slice()
                    .reverse()
                    .map((message: Message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isFromCustomer ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.isFromCustomer
                            ? "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                            : "bg-blue-500 text-white"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs opacity-70">
                            {formatDistanceToNow(new Date(message.createdAt), { 
                              addSuffix: true, 
                              locale: es 
                            })}
                          </span>
                          {!message.isFromCustomer && (
                            <div className="ml-2">
                              {message.isRead ? (
                                <CheckCheck className="h-3 w-3" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Cargando mensajes...</p>
                  </div>
                </div>
              )}
            </ScrollArea>

            {/* Message Input */}
            <div className="border-t border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center space-x-2">
                <Dialog open={isQuickRepliesOpen} onOpenChange={setIsQuickRepliesOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Respuestas Rápidas</DialogTitle>
                    </DialogHeader>
                    <ScrollArea className="max-h-96">
                      <div className="space-y-2">
                        {quickReplies.map((reply) => (
                          <Card 
                            key={reply.id}
                            className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                            onClick={() => handleQuickReply(reply)}
                          >
                            <CardContent className="p-3">
                              <h4 className="font-medium text-sm">{reply.title}</h4>
                              <p className="text-xs text-gray-500 mt-1">{reply.content}</p>
                              <Badge variant="outline" className="mt-2 text-xs">
                                Usado {reply.useCount} veces
                              </Badge>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </DialogContent>
                </Dialog>
                
                <div className="flex-1">
                  <Textarea
                    placeholder="Escribe tu mensaje..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    rows={1}
                    className="resize-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                  />
                </div>
                
                <Button 
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sendMessageMutation.isPending}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">Bandeja de Entrada Unificada</h3>
              <p className="max-w-md">
                Gestiona todas tus conversaciones de WhatsApp, Instagram, Facebook y TikTok en un solo lugar.
                Selecciona una conversación para comenzar.
              </p>
              
              {integrations.length === 0 && (
                <div className="mt-6">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Configurar Integraciones
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
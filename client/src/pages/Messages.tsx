import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Plus, Smartphone, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ConversationsList from "@/components/Messaging/ConversationsList";
import ChatWindow from "@/components/Messaging/ChatWindow";
import IntegrationsPanel from "@/components/Messaging/IntegrationsPanel";
import WhatsAppQRSetup from "@/components/Messaging/WhatsAppQRSetup";
import type { ChatIntegration, ChatPlatform, Conversation, Client, Lead } from "@shared/schema";

export default function Messages() {
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [showIntegrations, setShowIntegrations] = useState(false);
  const [showWhatsAppSetup, setShowWhatsAppSetup] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<string>("all");

  // Fetch integrations to check if any are connected
  const { data: integrations = [], isLoading: integrationsLoading } = useQuery<(ChatIntegration & { platform: ChatPlatform })[]>({
    queryKey: ["/api/messaging/integrations"],
  });

  // Fetch conversations
  const { data: allConversations = [], isLoading: conversationsLoading } = useQuery<(Conversation & { integration: ChatIntegration & { platform: ChatPlatform }; client?: Client; lead?: Lead })[]>({
    queryKey: ["/api/messaging/conversations"],
    enabled: integrations.some((integration: ChatIntegration & { platform: ChatPlatform }) => integration.isConnected),
  });

  // Filter conversations by platform
  const conversations = platformFilter === "all" 
    ? allConversations 
    : allConversations.filter((conv: Conversation & { integration: ChatIntegration & { platform: ChatPlatform }; client?: Client; lead?: Lead }) => conv.integration?.platform?.name === platformFilter);

  const hasConnectedIntegrations = integrations.some((integration: ChatIntegration & { platform: ChatPlatform }) => integration.isConnected);
  const whatsappIntegration = integrations.find((integration: ChatIntegration & { platform: ChatPlatform }) => 
    integration.platform?.name === 'whatsapp_qr'
  );

  if (integrationsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <MessageSquare className="h-8 w-8 animate-pulse mx-auto mb-4 text-primary-600" />
          <p className="text-muted-foreground">Cargando mensajería...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Mensajería Unificada
          </h1>
          <p className="text-muted-foreground">
            Gestiona todas tus conversaciones desde un solo lugar
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowIntegrations(true)}
            data-testid="button-integrations"
          >
            <Settings className="h-4 w-4 mr-2" />
            Configurar
          </Button>
          {hasConnectedIntegrations && (
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              {integrations.filter((i: ChatIntegration & { platform: ChatPlatform }) => i.isConnected).length} conectado(s)
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {!hasConnectedIntegrations ? (
          // No integrations setup
          <div className="flex items-center justify-center h-full">
            <Card className="w-full max-w-lg mx-4">
              <CardHeader className="text-center">
                <div className="mx-auto w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mb-4">
                  <MessageSquare className="h-6 w-6 text-primary-600" />
                </div>
                <CardTitle>Configura tu primera integración</CardTitle>
                <CardDescription>
                  Conecta WhatsApp, Telegram, Instagram o Facebook para comenzar a gestionar tus conversaciones
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full" 
                  onClick={() => setShowWhatsAppSetup(true)}
                  data-testid="button-setup-whatsapp"
                >
                  <Smartphone className="h-4 w-4 mr-2" />
                  Configurar WhatsApp QR
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setShowIntegrations(true)}
                  data-testid="button-setup-other"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Ver todas las opciones
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          // Main messaging interface
          <div className="flex h-full">
            {/* Conversations sidebar */}
            <div className="w-80 border-r flex flex-col bg-gray-50 dark:bg-gray-900/20">
              <div className="p-4 border-b bg-white dark:bg-gray-800">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-gray-900 dark:text-white">
                    Conversaciones
                  </h2>
                  {conversations.length > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {conversations.length}
                    </Badge>
                  )}
                </div>
                
                {/* Platform filter tabs */}
                <Tabs value={platformFilter} onValueChange={setPlatformFilter} className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="all" className="text-xs">Todas</TabsTrigger>
                    <TabsTrigger value="whatsapp_qr" className="text-xs">WhatsApp</TabsTrigger>
                    <TabsTrigger value="telegram" className="text-xs">Telegram</TabsTrigger>
                  </TabsList>
                  {/* Second row for more platforms */}
                  <div className="mt-2">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="instagram" className="text-xs">Instagram</TabsTrigger>
                      <TabsTrigger value="whatsapp_business" className="text-xs">WhatsApp Biz</TabsTrigger>
                      <TabsTrigger value="facebook" className="text-xs">Facebook</TabsTrigger>
                    </TabsList>
                  </div>
                </Tabs>
              </div>
              
              <div className="flex-1 overflow-hidden">
                {conversationsLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-center">
                      <MessageSquare className="h-6 w-6 animate-pulse mx-auto mb-2 text-primary-600" />
                      <p className="text-sm text-muted-foreground">Cargando conversaciones...</p>
                    </div>
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center p-4">
                      <MessageSquare className="h-8 w-8 mx-auto mb-3 text-gray-400" />
                      {platformFilter === "all" ? (
                        <>
                          <p className="text-sm text-muted-foreground mb-2">No hay conversaciones</p>
                          <p className="text-xs text-muted-foreground">
                            Las conversaciones aparecerán aquí cuando recibas mensajes
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm text-muted-foreground mb-2">Sin conversaciones de esta plataforma</p>
                          <p className="text-xs text-muted-foreground">
                            Cambia a "Todas" para ver conversaciones de otras plataformas
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <ConversationsList 
                    conversations={conversations}
                    selectedId={selectedConversationId}
                    onSelect={setSelectedConversationId}
                  />
                )}
              </div>
            </div>

            {/* Chat window */}
            <div className="flex-1 flex flex-col">
              {selectedConversationId ? (
                <ChatWindow 
                  conversationId={selectedConversationId}
                  onClose={() => setSelectedConversationId(null)}
                />
              ) : (
                <div className="flex items-center justify-center h-full bg-gray-50 dark:bg-gray-900/20">
                  <div className="text-center">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      Selecciona una conversación
                    </h3>
                    <p className="text-muted-foreground">
                      Elige una conversación de la lista para comenzar a chatear
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showIntegrations && (
        <IntegrationsPanel
          open={showIntegrations}
          onClose={() => setShowIntegrations(false)}
          integrations={integrations}
          onRefresh={() => {
            // Refresh integrations query
            window.location.reload();
          }}
        />
      )}

      {showWhatsAppSetup && (
        <WhatsAppQRSetup
          open={showWhatsAppSetup}
          onClose={() => setShowWhatsAppSetup(false)}
          integration={whatsappIntegration}
          onSuccess={() => {
            setShowWhatsAppSetup(false);
            // Refresh the page to reload integrations
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
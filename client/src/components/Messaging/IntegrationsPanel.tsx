import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { 
  Settings, 
  Smartphone, 
  Send, 
  Instagram, 
  Facebook, 
  Plus,
  Check,
  AlertCircle,
  Trash2,
  RefreshCw
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import WhatsAppQRSetup from "./WhatsAppQRSetup";
import TelegramBotSetup from "./TelegramBotSetup";
import InstagramSetup from "./InstagramSetup";
import WhatsAppBusinessSetup from "./WhatsAppBusinessSetup";
import FacebookSetup from "./FacebookSetup";

interface Platform {
  id: number;
  name: string;
  displayName: string;
  icon: string;
  color: string;
  requiresSetup: boolean;
  setupInstructions: string;
}

interface Integration {
  id: number;
  isConnected: boolean;
  status: string;
  connectionType: string;
  lastConnectedAt?: string;
  platform: Platform;
}

interface IntegrationsPanelProps {
  open: boolean;
  onClose: () => void;
  integrations: Integration[];
  onRefresh: () => void;
}

interface PlatformSetupState {
  show: boolean;
  platform: Platform | null;
  integration: Integration | null;
}

export default function IntegrationsPanel({ 
  open, 
  onClose, 
  integrations,
  onRefresh 
}: IntegrationsPanelProps) {
  const [setupState, setSetupState] = useState<PlatformSetupState>({
    show: false,
    platform: null,
    integration: null
  });
  const { toast } = useToast();

  // Available platforms
  const platforms: Platform[] = [
    {
      id: 1,
      name: "whatsapp_qr",
      displayName: "WhatsApp QR",
      icon: "smartphone",
      color: "#25D366",
      requiresSetup: true,
      setupInstructions: "Conecta WhatsApp escaneando un código QR con tu teléfono"
    },
    {
      id: 2,
      name: "whatsapp_business",
      displayName: "WhatsApp Business API",
      icon: "send",
      color: "#25D366",
      requiresSetup: true,
      setupInstructions: "Requiere configuración avanzada con Meta Business"
    },
    {
      id: 3,
      name: "telegram",
      displayName: "Telegram",
      icon: "send",
      color: "#0088cc",
      requiresSetup: true,
      setupInstructions: "Configura un bot de Telegram usando BotFather"
    },
    {
      id: 4,
      name: "instagram",
      displayName: "Instagram",
      icon: "instagram",
      color: "#E4405F",
      requiresSetup: true,
      setupInstructions: "Conecta tu cuenta business de Instagram via Meta"
    },
    {
      id: 5,
      name: "facebook",
      displayName: "Facebook Messenger",
      icon: "facebook",
      color: "#1877F2",
      requiresSetup: true,
      setupInstructions: "Conecta tu página de Facebook para recibir mensajes"
    }
  ];

  // Create integration mutation
  const createIntegrationMutation = useMutation({
    mutationFn: async (platformId: number) => {
      const response = await apiRequest("POST", "/api/messaging/integrations", {
        platformId,
        connectionType: "qr"
      });
      if (!response.ok) {
        throw new Error(`Failed to create integration: ${response.statusText}`);
      }
      return await response.json();
    },
    onSuccess: () => {
      onRefresh();
      toast({
        title: "Integración creada",
        description: "La integración ha sido configurada correctamente",
      });
    },
    onError: (error: any) => {
      console.error('Create integration error:', error);
      toast({
        title: "Error al crear integración",
        description: error.message || "No se pudo crear la integración",
        variant: "destructive",
      });
    },
  });

  // Delete integration mutation
  const deleteIntegrationMutation = useMutation({
    mutationFn: async (integrationId: number) => {
      return apiRequest("DELETE", `/api/messaging/integrations/${integrationId}`);
    },
    onSuccess: () => {
      onRefresh();
      toast({
        title: "Integración eliminada",
        description: "La integración ha sido eliminada correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al eliminar integración",
        description: error.message || "No se pudo eliminar la integración",
        variant: "destructive",
      });
    },
  });

  const getIntegrationForPlatform = (platformId: number) => {
    return integrations.find(integration => integration.platform.id === platformId);
  };

  const getStatusBadge = (integration: Integration) => {
    if (integration.isConnected) {
      return <Badge className="bg-green-100 text-green-800">Conectado</Badge>;
    }
    
    switch (integration.status) {
      case 'qr_required':
        return <Badge variant="secondary">QR Requerido</Badge>;
      case 'connecting':
        return <Badge variant="secondary">Conectando...</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">Desconectado</Badge>;
    }
  };

  const getPlatformIcon = (iconName: string) => {
    switch (iconName) {
      case 'smartphone':
        return <Smartphone className="h-6 w-6" />;
      case 'send':
        return <Send className="h-6 w-6" />;
      case 'instagram':
        return <Instagram className="h-6 w-6" />;
      case 'facebook':
        return <Facebook className="h-6 w-6" />;
      default:
        return <Settings className="h-6 w-6" />;
    }
  };

  return (
    <ErrorBoundary>
      <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configurar Integraciones
          </DialogTitle>
          <DialogDescription>
            Conecta tus plataformas de mensajería para gestionar todas las conversaciones desde un solo lugar
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          {platforms.map((platform) => {
            const integration = getIntegrationForPlatform(platform.id);
            
            return (
              <Card key={platform.id} className="relative">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div 
                        className="p-2 rounded-lg text-white"
                        style={{ backgroundColor: platform.color }}
                      >
                        {getPlatformIcon(platform.icon)}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{platform.displayName}</CardTitle>
                        <CardDescription className="text-sm">
                          {platform.setupInstructions}
                        </CardDescription>
                      </div>
                    </div>
                    {integration && getStatusBadge(integration)}
                  </div>
                </CardHeader>
                
                <CardContent>
                  {integration ? (
                    <div className="space-y-3">
                      {integration.isConnected && integration.lastConnectedAt && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Check className="h-4 w-4 text-green-600" />
                          Conectado desde {new Date(integration.lastConnectedAt).toLocaleDateString()}
                        </div>
                      )}
                      
                      {integration.status === 'error' && (
                        <div className="flex items-center gap-2 text-sm text-red-600">
                          <AlertCircle className="h-4 w-4" />
                          Error de conexión - Intenta reconectar
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            // Handle configuration for each platform
                            setSetupState({
                              show: true,
                              platform,
                              integration
                            });
                          }}
                          className="flex-1"
                          variant={integration.isConnected ? "outline" : "default"}
                          data-testid={`button-configure-${platform.name}`}
                        >
                          {integration.isConnected ? "Reconfigurar" : "Configurar"}
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteIntegrationMutation.mutate(integration.id)}
                          disabled={deleteIntegrationMutation.isPending}
                          data-testid={`button-delete-${platform.name}`}
                          title={deleteIntegrationMutation.isPending ? "Eliminando..." : "Eliminar integración"}
                          aria-label={deleteIntegrationMutation.isPending ? "Eliminando integración..." : "Eliminar integración"}
                        >
                          {deleteIntegrationMutation.isPending ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span className="sr-only">Eliminando...</span>
                            </>
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Esta plataforma no está configurada
                      </p>
                      
                      <Button
                        onClick={() => {
                          // Create integration first, then show setup
                          createIntegrationMutation.mutate(platform.id);
                        }}
                        disabled={createIntegrationMutation.isPending}
                        className="w-full"
                        data-testid={`button-add-${platform.name}`}
                      >
                        {createIntegrationMutation.isPending ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Configurando...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            Agregar {platform.displayName}
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </DialogContent>

      {/* Platform-specific setup components */}
      {setupState.show && setupState.platform && (
        <>
          {setupState.platform.name === 'whatsapp_qr' && (
            <WhatsAppQRSetup
              open={setupState.show}
              onClose={() => setSetupState({ show: false, platform: null, integration: null })}
              integration={setupState.integration || undefined}
              onSuccess={() => {
                onRefresh();
                setSetupState({ show: false, platform: null, integration: null });
              }}
            />
          )}

          {setupState.platform.name === 'telegram' && (
            <TelegramBotSetup
              open={setupState.show}
              onClose={() => setSetupState({ show: false, platform: null, integration: null })}
              integration={setupState.integration || undefined}
              onSuccess={() => {
                onRefresh();
                setSetupState({ show: false, platform: null, integration: null });
              }}
            />
          )}

          {setupState.platform.name === 'instagram' && (
            <InstagramSetup
              open={setupState.show}
              onClose={() => setSetupState({ show: false, platform: null, integration: null })}
              integration={setupState.integration || undefined}
              onSuccess={() => {
                onRefresh();
                setSetupState({ show: false, platform: null, integration: null });
              }}
            />
          )}

          {setupState.platform.name === 'whatsapp_business' && (
            <WhatsAppBusinessSetup
              open={setupState.show}
              onClose={() => setSetupState({ show: false, platform: null, integration: null })}
              integration={setupState.integration || undefined}
              onSuccess={() => {
                onRefresh();
                setSetupState({ show: false, platform: null, integration: null });
              }}
            />
          )}

          {setupState.platform.name === 'facebook' && (
            <FacebookSetup
              open={setupState.show}
              onClose={() => setSetupState({ show: false, platform: null, integration: null })}
              integration={setupState.integration || undefined}
              onSuccess={() => {
                onRefresh();
                setSetupState({ show: false, platform: null, integration: null });
              }}
            />
          )}
        </>
      )}
      </Dialog>
    </ErrorBoundary>
  );
}
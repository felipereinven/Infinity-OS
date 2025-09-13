import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import WhatsAppQRModal from '@/components/WhatsAppQRModal';
import { 
  MessageCircle, 
  Instagram, 
  Facebook, 
  Music,
  CheckCircle2,
  AlertCircle,
  Settings,
  Smartphone,
  Link,
  Eye,
  EyeOff,
  QrCode,
  CloudUpload
} from 'lucide-react';

interface ChatPlatform {
  id: number;
  name: string;
  icon: React.ComponentType<any>;
  color: string;
  description: string;
  fields: {
    name: string;
    label: string;
    type: 'text' | 'password' | 'url';
    placeholder: string;
    required: boolean;
  }[];
  setupSteps: string[];
}

interface ChatIntegration {
  id: number;
  platformId: number;
  phoneNumber?: string;
  apiKey?: string;
  webhookUrl?: string;
  isActive: boolean;
  syncStatus: string;
  connectionType?: string;
  createdAt: string;
}

const platforms: ChatPlatform[] = [
  {
    id: 1,
    name: 'WhatsApp',
    icon: MessageCircle,
    color: 'bg-green-500',
    description: 'Conecta tu WhatsApp Business usando la API oficial de Meta',
    fields: [
      {
        name: 'appId',
        label: 'App ID',
        type: 'text',
        placeholder: 'Ej: 123456789012345',
        required: true
      },
      {
        name: 'appSecret',
        label: 'App Secret',
        type: 'password',
        placeholder: 'Ej: abc123def456...',
        required: true
      },
      {
        name: 'accessToken',
        label: 'Access Token',
        type: 'password',
        placeholder: 'Ej: EAABwzLix...ABC123',
        required: true
      },
      {
        name: 'phoneNumberId',
        label: 'Phone Number ID',
        type: 'text',
        placeholder: 'Ej: 109876543210987',
        required: true
      },
      {
        name: 'phoneNumber',
        label: 'Número de teléfono (con código país)',
        type: 'text',
        placeholder: 'Ej: +1234567890',
        required: true
      }
    ],
    setupSteps: [
      'Ve a Meta for Developers (developers.facebook.com)',
      'Crea una app y agrega WhatsApp Business API',
      'Obtén tu App ID, App Secret y Access Token',
      'Copia tu Phone Number ID desde la consola',
      'Ingresa todos los datos en el formulario'
    ]
  },
  {
    id: 2,
    name: 'Instagram',
    icon: Instagram,
    color: 'bg-pink-500',
    description: 'Conecta tu cuenta de Instagram con un solo clic',
    fields: [],
    setupSteps: [
      'Haz clic en "Conectar Instagram"',
      'Autoriza el acceso a tu cuenta de Instagram',
      'Selecciona la página que quieres conectar',
      '¡Empieza a recibir mensajes directos!'
    ]
  },
  {
    id: 3,
    name: 'Facebook',
    icon: Facebook,
    color: 'bg-blue-600',
    description: 'Gestiona Messenger de tu página de Facebook fácilmente',
    fields: [],
    setupSteps: [
      'Haz clic en "Conectar Facebook"',
      'Inicia sesión en tu cuenta de Facebook',
      'Autoriza el acceso a tu página de negocio',
      'Comienza a gestionar Messenger desde aquí'
    ]
  },
  {
    id: 4,
    name: 'TikTok',
    icon: Music,
    color: 'bg-black',
    description: 'Conecta tu cuenta de TikTok Business para mensajes',
    fields: [],
    setupSteps: [
      'Haz clic en "Conectar TikTok"',
      'Autoriza el acceso a tu cuenta de TikTok Business',
      'Confirma los permisos de mensajería',
      'Recibe mensajes de TikTok en tu bandeja'
    ]
  }
];

export default function Integrations() {
  const { toast } = useToast();
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [expandedPlatform, setExpandedPlatform] = useState<number | null>(null);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showWhatsAppQRModal, setShowWhatsAppQRModal] = useState(false);
  const [whatsAppConnecting, setWhatsAppConnecting] = useState(false);
  const [whatsAppForm, setWhatsAppForm] = useState({
    appId: '',
    appSecret: '',
    accessToken: '',
    phoneNumberId: '',
    phoneNumber: ''
  });
  const [whatsAppFormErrors, setWhatsAppFormErrors] = useState<Record<string, string>>({});

  // Fetch existing integrations
  const { data: integrations = [] } = useQuery<ChatIntegration[]>({
    queryKey: ['/api/crm/chat-integrations'],
  });

  // Create integration mutation
  const createIntegrationMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/crm/chat-integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create integration');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/crm/chat-integrations'] });
      toast({
        title: 'Integración creada',
        description: 'La plataforma se ha conectado exitosamente',
      });
      setExpandedPlatform(null);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'No se pudo crear la integración',
        variant: 'destructive',
      });
    },
  });

  // Update integration mutation
  const updateIntegrationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await fetch(`/api/crm/chat-integrations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update integration');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/crm/chat-integrations'] });
      toast({
        title: 'Integración actualizada',
        description: 'Los cambios se han guardado correctamente',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'No se pudo actualizar la integración',
        variant: 'destructive',
      });
    },
  });

  const handleConnect = (platform: ChatPlatform) => {
    const existingIntegration = integrations.find(i => i.platformId === platform.id);
    
    if (existingIntegration && existingIntegration.isActive) {
      // Disconnect
      updateIntegrationMutation.mutate({
        id: existingIntegration.id,
        data: { isActive: false }
      });
    } else if (platform.id === 1) {
      // WhatsApp - Show dual options
      setExpandedPlatform(platform.id);
    } else {
      // OAuth flow for social media
      handleOAuthConnect(platform);
    }
  };

  const getWhatsAppWebQRIntegration = () => {
    return integrations.find(i => i.platformId === 1 && i.connectionType === 'web_qr');
  };

  const handleWhatsAppCloudAPI = () => {
    setShowWhatsAppModal(true);
    // Reset form
    setWhatsAppForm({
      appId: '',
      appSecret: '',
      accessToken: '',
      phoneNumberId: '',
      phoneNumber: ''
    });
    setWhatsAppFormErrors({});
  };

  const handleWhatsAppWebQR = () => {
    setShowWhatsAppQRModal(true);
  };

  const handleWhatsAppConnect = () => {
    setShowWhatsAppModal(true);
    // Reset form
    setWhatsAppForm({
      appId: '',
      appSecret: '',
      accessToken: '',
      phoneNumberId: '',
      phoneNumber: ''
    });
    setWhatsAppFormErrors({});
  };
  
  const validateWhatsAppForm = () => {
    const errors: Record<string, string> = {};
    
    if (!whatsAppForm.appId.trim()) {
      errors.appId = 'App ID es requerido';
    }
    
    if (!whatsAppForm.appSecret.trim()) {
      errors.appSecret = 'App Secret es requerido';
    }
    
    if (!whatsAppForm.accessToken.trim()) {
      errors.accessToken = 'Access Token es requerido';
    }
    
    if (!whatsAppForm.phoneNumberId.trim()) {
      errors.phoneNumberId = 'Phone Number ID es requerido';
    }
    
    if (!whatsAppForm.phoneNumber.trim()) {
      errors.phoneNumber = 'Número de teléfono es requerido';
    } else if (!whatsAppForm.phoneNumber.match(/^\+\d{10,15}$/)) {
      errors.phoneNumber = 'Formato inválido. Use +1234567890';
    }
    
    setWhatsAppFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handleWhatsAppSubmit = async () => {
    if (!validateWhatsAppForm()) {
      return;
    }
    
    setWhatsAppConnecting(true);
    
    try {
      // Test connection first
      const testResponse = await fetch('/api/whatsapp/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(whatsAppForm)
      });
      
      if (!testResponse.ok) {
        const error = await testResponse.json();
        throw new Error(error.message || 'Error al probar la conexión');
      }
      
      // If test succeeds, save the integration
      const data = {
        platformId: 1,
        phoneNumber: whatsAppForm.phoneNumber,
        appId: whatsAppForm.appId,
        appSecret: whatsAppForm.appSecret,
        accessToken: whatsAppForm.accessToken,
        phoneNumberId: whatsAppForm.phoneNumberId,
        isActive: true,
        syncStatus: 'connected'
      };
      
      await createIntegrationMutation.mutateAsync(data);
      setShowWhatsAppModal(false);
      
      toast({
        title: '¡WhatsApp Business conectado!',
        description: 'Tu WhatsApp está listo para enviar y recibir mensajes',
      });
      
    } catch (error: any) {
      toast({
        title: 'Error de conexión',
        description: error.message || 'No se pudo conectar WhatsApp',
        variant: 'destructive'
      });
    } finally {
      setWhatsAppConnecting(false);
    }
  };

  const handleOAuthConnect = (platform: ChatPlatform) => {
    // For demo purposes, simulate the OAuth flow since real OAuth requires valid app credentials
    toast({
      title: 'Configuración OAuth requerida',
      description: `Para conectar ${platform.name}, necesitas registrar una aplicación en Meta Developer Console y configurar las credenciales OAuth reales.`,
    });
    
    // Show a demo connection dialog
    setTimeout(() => {
      toast({
        title: 'Demo: Simulando conexión exitosa',
        description: `Simulando conexión exitosa con ${platform.name} para demostración`,
      });
      
      // Create demo integration
      const data = {
        platformId: platform.id,
        isActive: true,
        syncStatus: 'connected'
      };
      createIntegrationMutation.mutate(data);
    }, 2000);
  };

  const toggleIntegration = (integration: ChatIntegration) => {
    updateIntegrationMutation.mutate({
      id: integration.id,
      data: { isActive: !integration.isActive }
    });
  };

  const togglePasswordVisibility = (key: string) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getIntegrationStatus = (platformId: number, connectionType?: string) => {
    // For WhatsApp Web QR, specifically look for web_qr integrations
    let integration;
    if (platformId === 1 && connectionType === 'web_qr') {
      integration = integrations.find(i => i.platformId === platformId && i.connectionType === 'web_qr');
    } else {
      integration = integrations.find(i => i.platformId === platformId);
    }
    
    if (!integration) return { status: 'not_configured', label: 'No configurado', color: 'bg-gray-400' };
    if (!integration.isActive) return { status: 'inactive', label: 'Inactivo', color: 'bg-yellow-500' };
    if (integration.syncStatus === 'connected') return { status: 'connected', label: 'Conectado', color: 'bg-green-500' };
    if (integration.syncStatus === 'error') return { status: 'error', label: 'Error', color: 'bg-red-500' };
    return { status: 'pending', label: 'Pendiente', color: 'bg-blue-500' };
  };

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Integraciones de Chat
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Conecta tus plataformas de comunicación para gestionar todos los mensajes desde un solo lugar
            </p>
          </div>
        </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {platforms.map(platform => {
          const status = getIntegrationStatus(platform.id);
          const IconComponent = platform.icon;
          
          return (
            <Card key={platform.id} className="relative">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${platform.color} text-white`}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{platform.name}</p>
                      <Badge 
                        variant="secondary" 
                        className={`${status.color} text-white text-xs`}
                      >
                        {status.label}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpandedPlatform(
                      expandedPlatform === platform.id ? null : platform.id
                    )}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Platform Configuration */}
      <div className="space-y-4">
        {platforms.map(platform => {
          const integration = integrations.find(i => i.platformId === platform.id);
          const IconComponent = platform.icon;
          const isExpanded = expandedPlatform === platform.id;
          
          return (
            <Card key={platform.id} className={isExpanded ? 'ring-2 ring-primary' : ''}>
              <CardHeader className="cursor-pointer" onClick={() => setExpandedPlatform(isExpanded ? null : platform.id)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-3 rounded-lg ${platform.color} text-white`}>
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center space-x-2">
                        <span>{platform.name}</span>
                        {integration && (
                          <div className="flex items-center space-x-2">
                            {integration.syncStatus === 'connected' ? (
                              <CheckCircle2 className="h-5 w-5 text-green-500" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-yellow-500" />
                            )}
                            <Switch
                              checked={integration.isActive}
                              onCheckedChange={() => toggleIntegration(integration)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        )}
                      </CardTitle>
                      <CardDescription>{platform.description}</CardDescription>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    {isExpanded ? 'Ocultar' : 'Configurar'}
                  </Button>
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="pt-0">
                  <Separator className="mb-6" />
                  
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
                    {/* Simple Connection */}
                    <div className="space-y-6">
                      <h3 className="text-xl font-semibold mb-6">Conectar {platform.name}</h3>
                      
                      {/* Special handling for WhatsApp Web QR */}
                      {platform.id === 1 ? (
                        // WhatsApp - check for specific connection types
                        (() => {
                          const webQRIntegration = getWhatsAppWebQRIntegration();
                          
                          if (webQRIntegration) {
                            // WhatsApp Web QR integration exists - show management options
                            return (
                              <div className="text-center space-y-4">
                                <div className={`w-20 h-20 ${webQRIntegration.syncStatus === 'connected' ? 'bg-green-500' : webQRIntegration.syncStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500'} rounded-full flex items-center justify-center mx-auto`}>
                                  {webQRIntegration.syncStatus === 'connected' ? (
                                    <CheckCircle2 className="h-10 w-10 text-white" />
                                  ) : webQRIntegration.syncStatus === 'error' ? (
                                    <AlertCircle className="h-10 w-10 text-white" />
                                  ) : (
                                    <QrCode className="h-10 w-10 text-white" />
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium">
                                    {webQRIntegration.syncStatus === 'connected' ? 'WhatsApp Web Conectado' : 
                                     webQRIntegration.syncStatus === 'error' ? 'Error en WhatsApp Web' :
                                     'WhatsApp Web Configurado'}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {webQRIntegration.syncStatus === 'connected' ? 'Tu WhatsApp Web está funcionando correctamente' :
                                     webQRIntegration.syncStatus === 'error' ? 'Hay un problema con la conexión. Intenta reconectar.' :
                                     'Configuración completada, esperando conexión'}
                                  </p>
                                </div>
                                <div className="flex items-center justify-center space-x-2">
                                  <Switch
                                    checked={webQRIntegration.isActive}
                                    onCheckedChange={() => toggleIntegration(webQRIntegration)}
                                  />
                                  <span className="text-sm">
                                    {webQRIntegration.isActive ? 'Activo' : 'Pausado'}
                                  </span>
                                </div>
                                <div className="flex space-x-2">
                                  <Button 
                                    onClick={() => handleConnect(platform)}
                                    variant="outline"
                                    className="flex-1"
                                    disabled={updateIntegrationMutation.isPending}
                                    data-testid="button-disconnect-whatsapp"
                                  >
                                    Desconectar
                                  </Button>
                                  <Button 
                                    onClick={handleWhatsAppWebQR}
                                    variant="default"
                                    className="flex-1"
                                    data-testid="button-reconnect-whatsapp"
                                  >
                                    {webQRIntegration.syncStatus === 'error' ? 'Reconectar' : 'Regenerar QR'}
                                  </Button>
                                </div>
                              </div>
                            );
                          } else {
                            // No WhatsApp Web QR integration - show connection options
                            return (
                              <div className="text-center space-y-4">
                                <div className={`w-20 h-20 ${platform.color} rounded-full flex items-center justify-center mx-auto`}>
                                  <IconComponent className="h-10 w-10 text-white" />
                                </div>
                                <p className="text-muted-foreground">
                                  {platform.description}
                                </p>
                                
                                <div className="space-y-3">
                                  <h4 className="font-medium text-gray-900 dark:text-gray-100">
                                    Elige tu método de conexión:
                                  </h4>
                                  
                                  <div className="grid grid-cols-1 gap-3">
                                    {/* WhatsApp Web QR Option */}
                                    <Card className="p-4 border-2 hover:border-green-300 transition-colors cursor-pointer"
                                          onClick={handleWhatsAppWebQR}
                                          data-testid="card-whatsapp-qr">
                                      <div className="flex items-center space-x-3">
                                        <div className="bg-green-100 p-2 rounded-lg">
                                          <QrCode className="h-6 w-6 text-green-600" />
                                        </div>
                                        <div className="text-left flex-1">
                                          <h5 className="font-medium text-sm">WhatsApp Web (Recomendado)</h5>
                                          <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Escanea QR como WhatsApp Web - Simple y rápido
                                          </p>
                                        </div>
                                      </div>
                                    </Card>
                                    
                                    {/* WhatsApp Cloud API Option */}
                                    <Card className="p-4 border-2 hover:border-blue-300 transition-colors cursor-pointer"
                                          onClick={handleWhatsAppCloudAPI}
                                          data-testid="card-whatsapp-cloud">
                                      <div className="flex items-center space-x-3">
                                        <div className="bg-blue-100 p-2 rounded-lg">
                                          <CloudUpload className="h-6 w-6 text-blue-600" />
                                        </div>
                                        <div className="text-left flex-1">
                                          <h5 className="font-medium text-sm">WhatsApp Cloud API</h5>
                                          <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Para usuarios avanzados con credenciales de Meta
                                          </p>
                                        </div>
                                      </div>
                                    </Card>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                        })()
                      ) : (
                        // Other platforms
                        !integration ? (
                          <div className="text-center space-y-4">
                            <div className={`w-20 h-20 ${platform.color} rounded-full flex items-center justify-center mx-auto`}>
                              <IconComponent className="h-10 w-10 text-white" />
                            </div>
                            <p className="text-muted-foreground">
                              {platform.description}
                            </p>
                            <Button 
                              onClick={() => handleConnect(platform)}
                              className="w-full"
                              size="lg"
                              disabled={createIntegrationMutation.isPending}
                            >
                              {createIntegrationMutation.isPending ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                  Conectando...
                                </>
                              ) : (
                                <>
                                  <Link className="h-5 w-5 mr-2" />
                                  Conectar {platform.name}
                                </>
                              )}
                            </Button>
                          </div>
                        ) : (
                          <div className="text-center space-y-4">
                            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto">
                              <CheckCircle2 className="h-10 w-10 text-white" />
                            </div>
                            <div>
                              <p className="font-medium text-green-600">¡Conectado exitosamente!</p>
                              <p className="text-sm text-muted-foreground">
                                Tu {platform.name} está funcionando correctamente
                              </p>
                            </div>
                            <div className="flex items-center justify-center space-x-2">
                              <Switch
                                checked={integration.isActive}
                                onCheckedChange={() => toggleIntegration(integration)}
                              />
                              <span className="text-sm">
                                {integration.isActive ? 'Activo' : 'Pausado'}
                              </span>
                            </div>
                            <Button 
                              onClick={() => handleConnect(platform)}
                              variant="outline"
                              className="w-full"
                              disabled={updateIntegrationMutation.isPending}
                            >
                              Desconectar
                            </Button>
                          </div>
                        )
                      )}
                    </div>

                    {/* Setup Guide */}
                    <div className="space-y-6">
                      <h3 className="text-xl font-semibold mb-6">Guía de Configuración</h3>
                      <div className="space-y-4">
                        {platform.setupSteps.map((step, index) => (
                          <div key={index} className="flex items-start space-x-4 p-3 bg-muted/50 rounded-lg">
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center font-medium">
                              {index + 1}
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">{step}</p>
                          </div>
                        ))}
                      </div>
                      
                      {integration && (
                        <div className="mt-6 p-4 bg-muted rounded-lg">
                          <h4 className="font-medium mb-2">Estado de la Integración</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between">
                              <span>Estado:</span>
                              <Badge className={getIntegrationStatus(platform.id).color}>
                                {getIntegrationStatus(platform.id).label}
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Configurada:</span>
                              <span>{new Date(integration.createdAt).toLocaleDateString()}</span>
                            </div>
                            {integration.phone_number && (
                              <div className="flex items-center justify-between">
                                <span>Teléfono:</span>
                                <span>{integration.phone_number}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Webhook Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Link className="h-5 w-5" />
            <span>Información de Webhooks</span>
          </CardTitle>
          <CardDescription>
            URLs que necesitarás para configurar los webhooks en cada plataforma
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>WhatsApp Webhook URL</Label>
              <div className="flex items-center space-x-2">
                <Input 
                  value={`${window.location.origin}/api/webhooks/whatsapp`} 
                  readOnly 
                  className="font-mono text-sm"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/whatsapp`);
                    toast({ title: 'URL copiada al portapapeles' });
                  }}
                >
                  Copiar
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Instagram Webhook URL</Label>
              <div className="flex items-center space-x-2">
                <Input 
                  value={`${window.location.origin}/api/webhooks/instagram`} 
                  readOnly 
                  className="font-mono text-sm"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/instagram`);
                    toast({ title: 'URL copiada al portapapeles' });
                  }}
                >
                  Copiar
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Facebook Webhook URL</Label>
              <div className="flex items-center space-x-2">
                <Input 
                  value={`${window.location.origin}/api/webhooks/facebook`} 
                  readOnly 
                  className="font-mono text-sm"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/facebook`);
                    toast({ title: 'URL copiada al portapapeles' });
                  }}
                >
                  Copiar
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>TikTok Webhook URL</Label>
              <div className="flex items-center space-x-2">
                <Input 
                  value={`${window.location.origin}/api/webhooks/tiktok`} 
                  readOnly 
                  className="font-mono text-sm"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/tiktok`);
                    toast({ title: 'URL copiada al portapapeles' });
                  }}
                >
                  Copiar
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Connection Modal */}
      <Dialog open={showWhatsAppModal} onOpenChange={setShowWhatsAppModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <MessageCircle className="h-6 w-6 text-green-500" />
              <span>Conectar WhatsApp Business</span>
            </DialogTitle>
            <DialogDescription>
              Ingresa las credenciales de tu WhatsApp Cloud API para conectar tu cuenta business
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Setup Instructions */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Pasos de configuración:</h4>
              <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
                <li>Ve a <a href="https://developers.facebook.com" target="_blank" rel="noopener" className="underline">Meta for Developers</a></li>
                <li>Crea una app y agrega "WhatsApp Business API"</li>
                <li>Obtén tu App ID, App Secret y Access Token</li>
                <li>Copia tu Phone Number ID desde la consola</li>
                <li>Completa el formulario abajo</li>
              </ol>
            </div>
            
            {/* Connection Form */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="appId">App ID *</Label>
                <Input
                  id="appId"
                  placeholder="Ej: 123456789012345"
                  value={whatsAppForm.appId}
                  onChange={(e) => setWhatsAppForm({ ...whatsAppForm, appId: e.target.value })}
                  className={whatsAppFormErrors.appId ? "border-red-500" : ""}
                  data-testid="input-whatsapp-app-id"
                />
                {whatsAppFormErrors.appId && (
                  <p className="text-sm text-red-500">{whatsAppFormErrors.appId}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="appSecret">App Secret *</Label>
                <div className="relative">
                  <Input
                    id="appSecret"
                    type={showPasswords.appSecret ? "text" : "password"}
                    placeholder="Ej: abc123def456..."
                    value={whatsAppForm.appSecret}
                    onChange={(e) => setWhatsAppForm({ ...whatsAppForm, appSecret: e.target.value })}
                    className={whatsAppFormErrors.appSecret ? "border-red-500" : ""}
                    data-testid="input-whatsapp-app-secret"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => togglePasswordVisibility('appSecret')}
                  >
                    {showPasswords.appSecret ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {whatsAppFormErrors.appSecret && (
                  <p className="text-sm text-red-500">{whatsAppFormErrors.appSecret}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="accessToken">Access Token *</Label>
                <div className="relative">
                  <Input
                    id="accessToken"
                    type={showPasswords.accessToken ? "text" : "password"}
                    placeholder="Ej: EAABwzLix...ABC123"
                    value={whatsAppForm.accessToken}
                    onChange={(e) => setWhatsAppForm({ ...whatsAppForm, accessToken: e.target.value })}
                    className={whatsAppFormErrors.accessToken ? "border-red-500" : ""}
                    data-testid="input-whatsapp-access-token"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => togglePasswordVisibility('accessToken')}
                  >
                    {showPasswords.accessToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {whatsAppFormErrors.accessToken && (
                  <p className="text-sm text-red-500">{whatsAppFormErrors.accessToken}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phoneNumberId">Phone Number ID *</Label>
                <Input
                  id="phoneNumberId"
                  placeholder="Ej: 109876543210987"
                  value={whatsAppForm.phoneNumberId}
                  onChange={(e) => setWhatsAppForm({ ...whatsAppForm, phoneNumberId: e.target.value })}
                  className={whatsAppFormErrors.phoneNumberId ? "border-red-500" : ""}
                  data-testid="input-whatsapp-phone-number-id"
                />
                {whatsAppFormErrors.phoneNumberId && (
                  <p className="text-sm text-red-500">{whatsAppFormErrors.phoneNumberId}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Número de teléfono *</Label>
                <Input
                  id="phoneNumber"
                  placeholder="Ej: +1234567890"
                  value={whatsAppForm.phoneNumber}
                  onChange={(e) => setWhatsAppForm({ ...whatsAppForm, phoneNumber: e.target.value })}
                  className={whatsAppFormErrors.phoneNumber ? "border-red-500" : ""}
                  data-testid="input-whatsapp-phone-number"
                />
                {whatsAppFormErrors.phoneNumber && (
                  <p className="text-sm text-red-500">{whatsAppFormErrors.phoneNumber}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Incluye el código de país (ej: +52 para México, +1 para USA)
                </p>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-6">
              <Button
                variant="outline"
                onClick={() => setShowWhatsAppModal(false)}
                disabled={whatsAppConnecting}
                data-testid="button-cancel-whatsapp"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleWhatsAppSubmit}
                disabled={whatsAppConnecting}
                className="bg-green-600 hover:bg-green-700"
                data-testid="button-connect-whatsapp"
              >
                {whatsAppConnecting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Conectando...
                  </>
                ) : (
                  'Conectar WhatsApp'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* OAuth Configuration Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="h-5 w-5" />
            <span>Configuración OAuth Real</span>
          </CardTitle>
          <CardDescription>
            Para conectar plataformas sociales en producción, necesitas configurar aplicaciones OAuth reales
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Instagram y Facebook</h4>
              <div className="text-sm text-blue-800 dark:text-blue-200 space-y-2">
                <p>1. Ve a <a href="https://developers.facebook.com" target="_blank" rel="noopener" className="underline font-medium">Meta Developer Console</a></p>
                <p>2. Crea una nueva aplicación de tipo "Consumidor"</p>
                <p>3. Agrega los productos "Instagram Basic Display" y "Facebook Login"</p>
                <p>4. Configura las URLs de redirección:</p>
                <ul className="ml-4 space-y-1 font-mono text-xs">
                  <li>• {window.location.origin}/integrations/callback/instagram</li>
                  <li>• {window.location.origin}/integrations/callback/facebook</li>
                </ul>
                <p>5. Copia el App ID y App Secret a las variables de entorno</p>
              </div>
            </div>
            
            <div className="bg-purple-50 dark:bg-purple-950/30 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
              <h4 className="font-medium text-purple-900 dark:text-purple-100 mb-2">TikTok</h4>
              <div className="text-sm text-purple-800 dark:text-purple-200 space-y-2">
                <p>1. Ve a <a href="https://developers.tiktok.com" target="_blank" rel="noopener" className="underline font-medium">TikTok Developers</a></p>
                <p>2. Crea una nueva aplicación</p>
                <p>3. Agrega el producto "Login Kit"</p>
                <p>4. Configura la URL de redirección: <span className="font-mono text-xs">{window.location.origin}/integrations/callback/tiktok</span></p>
                <p>5. Copia el Client Key y Client Secret</p>
              </div>
            </div>
            
            <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
              <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-2">Variables de Entorno Requeridas</h4>
              <div className="text-sm text-amber-800 dark:text-amber-200 space-y-1 font-mono">
                <p>INSTAGRAM_CLIENT_ID=tu_app_id</p>
                <p>INSTAGRAM_CLIENT_SECRET=tu_app_secret</p>
                <p>FACEBOOK_CLIENT_ID=tu_app_id</p>
                <p>FACEBOOK_CLIENT_SECRET=tu_app_secret</p>
                <p>TIKTOK_CLIENT_KEY=tu_client_key</p>
                <p>TIKTOK_CLIENT_SECRET=tu_client_secret</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp QR Modal */}
      <WhatsAppQRModal
        isOpen={showWhatsAppQRModal}
        onClose={() => setShowWhatsAppQRModal(false)}
        onSuccess={() => {
          toast({
            title: '¡WhatsApp conectado!',
            description: 'Tu WhatsApp Web se ha conectado exitosamente',
          });
        }}
        existingIntegrations={integrations}
      />
      </div>
    </div>
  );
}
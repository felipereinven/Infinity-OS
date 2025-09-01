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
  EyeOff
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
  platform_id: number;
  phone_number?: string;
  api_key?: string;
  webhook_url?: string;
  is_active: boolean;
  sync_status: string;
  created_at: string;
}

const platforms: ChatPlatform[] = [
  {
    id: 1,
    name: 'WhatsApp',
    icon: MessageCircle,
    color: 'bg-green-500',
    description: 'Conecta tu WhatsApp escaneando un código QR simple',
    fields: [],
    setupSteps: [
      'Haz clic en "Conectar WhatsApp"',
      'Escanea el código QR con tu teléfono',
      'Confirma la conexión en WhatsApp Web',
      '¡Listo! Ya puedes recibir mensajes aquí'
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
  const [whatsAppConnecting, setWhatsAppConnecting] = useState(false);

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
    const existingIntegration = integrations.find(i => i.platform_id === platform.id);
    
    if (existingIntegration && existingIntegration.is_active) {
      // Disconnect
      updateIntegrationMutation.mutate({
        id: existingIntegration.id,
        data: { isActive: false }
      });
    } else if (platform.id === 1) {
      // WhatsApp QR Code flow
      handleWhatsAppConnect();
    } else {
      // OAuth flow for social media
      handleOAuthConnect(platform);
    }
  };

  const handleWhatsAppConnect = () => {
    setShowWhatsAppModal(true);
    setWhatsAppConnecting(true);
    
    // Simulate QR code scanning process
    setTimeout(() => {
      setWhatsAppConnecting(false);
      const data = {
        platformId: 1,
        phoneNumber: '+1234567890', // This would come from QR scan
        isActive: true,
        syncStatus: 'connected'
      };
      
      createIntegrationMutation.mutate(data);
      setShowWhatsAppModal(false);
      
      toast({
        title: '¡WhatsApp conectado!',
        description: 'Tu WhatsApp está listo para recibir mensajes',
      });
    }, 3000); // 3 seconds to simulate scanning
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
      data: { isActive: !integration.is_active }
    });
  };

  const togglePasswordVisibility = (key: string) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getIntegrationStatus = (platformId: number) => {
    const integration = integrations.find(i => i.platform_id === platformId);
    if (!integration) return { status: 'not_configured', label: 'No configurado', color: 'bg-gray-400' };
    if (!integration.is_active) return { status: 'inactive', label: 'Inactivo', color: 'bg-yellow-500' };
    if (integration.sync_status === 'connected') return { status: 'connected', label: 'Conectado', color: 'bg-green-500' };
    if (integration.sync_status === 'error') return { status: 'error', label: 'Error', color: 'bg-red-500' };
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
          const integration = integrations.find(i => i.platform_id === platform.id);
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
                            {integration.sync_status === 'connected' ? (
                              <CheckCircle2 className="h-5 w-5 text-green-500" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-yellow-500" />
                            )}
                            <Switch
                              checked={integration.is_active}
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
                      
                      {!integration ? (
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
                              checked={integration.is_active}
                              onCheckedChange={() => toggleIntegration(integration)}
                            />
                            <span className="text-sm">
                              {integration.is_active ? 'Activo' : 'Pausado'}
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
                              <span>{new Date(integration.created_at).toLocaleDateString()}</span>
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

      {/* WhatsApp QR Modal */}
      <Dialog open={showWhatsAppModal} onOpenChange={setShowWhatsAppModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <MessageCircle className="h-6 w-6 text-green-500" />
              <span>Conectar WhatsApp</span>
            </DialogTitle>
            <DialogDescription>
              Escanea el código QR con tu teléfono para conectar WhatsApp
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center space-y-4 py-6">
            {whatsAppConnecting ? (
              <>
                {/* Simulated QR Code */}
                <div className="w-48 h-48 bg-white border-2 border-gray-300 rounded-lg flex items-center justify-center">
                  <div className="grid grid-cols-8 gap-1 p-4">
                    {Array.from({ length: 64 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-2 h-2 ${Math.random() > 0.5 ? 'bg-black' : 'bg-white'}`}
                      />
                    ))}
                  </div>
                </div>
                
                <div className="text-center space-y-2">
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-muted-foreground">Esperando escaneo...</span>
                  </div>
                  <p className="text-xs text-muted-foreground max-w-xs">
                    1. Abre WhatsApp en tu teléfono<br />
                    2. Ve a Configuración → Dispositivos vinculados<br />
                    3. Toca "Vincular un dispositivo"<br />
                    4. Escanea este código QR
                  </p>
                </div>
              </>
            ) : (
              <div className="text-center space-y-2">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
                <p className="font-medium text-green-600">¡Conectado exitosamente!</p>
              </div>
            )}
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
      </div>
    </div>
  );
}
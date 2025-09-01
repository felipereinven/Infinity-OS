import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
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
    description: 'Conecta tu WhatsApp Business para recibir y enviar mensajes',
    fields: [
      {
        name: 'phone_number',
        label: 'Número de Teléfono',
        type: 'text',
        placeholder: '+1 555 123 4567',
        required: true
      },
      {
        name: 'api_key',
        label: 'API Key de WhatsApp Business',
        type: 'password',
        placeholder: 'Tu API key de WhatsApp Business',
        required: true
      }
    ],
    setupSteps: [
      'Crea una cuenta de WhatsApp Business API',
      'Obtén tu API key desde el panel de WhatsApp Business',
      'Configura tu número de teléfono verificado',
      'Ingresa los datos en el formulario y activa la integración'
    ]
  },
  {
    id: 2,
    name: 'Instagram',
    icon: Instagram,
    color: 'bg-pink-500',
    description: 'Gestiona los mensajes directos de Instagram desde un solo lugar',
    fields: [
      {
        name: 'access_token',
        label: 'Token de Acceso',
        type: 'password',
        placeholder: 'Tu token de acceso de Instagram',
        required: true
      },
      {
        name: 'page_id',
        label: 'ID de la Página',
        type: 'text',
        placeholder: 'ID de tu página de Instagram',
        required: true
      }
    ],
    setupSteps: [
      'Ve a Facebook Developers y crea una aplicación',
      'Configura Instagram Basic Display API',
      'Obtén el token de acceso para tu página',
      'Copia el ID de tu página de Instagram',
      'Completa el formulario y activa la integración'
    ]
  },
  {
    id: 3,
    name: 'Facebook',
    icon: Facebook,
    color: 'bg-blue-600',
    description: 'Unifica los mensajes de Facebook Messenger en tu bandeja',
    fields: [
      {
        name: 'page_access_token',
        label: 'Token de Página',
        type: 'password',
        placeholder: 'Token de acceso de tu página de Facebook',
        required: true
      },
      {
        name: 'page_id',
        label: 'ID de la Página',
        type: 'text',
        placeholder: 'ID de tu página de Facebook',
        required: true
      },
      {
        name: 'webhook_verify_token',
        label: 'Token de Verificación',
        type: 'password',
        placeholder: 'Token para verificar webhooks',
        required: true
      }
    ],
    setupSteps: [
      'Accede a Facebook Developers',
      'Crea una aplicación y configura Messenger',
      'Obtén el token de acceso de tu página',
      'Configura los webhooks con el token de verificación',
      'Ingresa todos los datos y activa la integración'
    ]
  },
  {
    id: 4,
    name: 'TikTok',
    icon: Music,
    color: 'bg-black',
    description: 'Conecta TikTok for Business para gestionar mensajes comerciales',
    fields: [
      {
        name: 'app_id',
        label: 'App ID',
        type: 'text',
        placeholder: 'ID de tu aplicación de TikTok',
        required: true
      },
      {
        name: 'app_secret',
        label: 'App Secret',
        type: 'password',
        placeholder: 'Secret de tu aplicación',
        required: true
      },
      {
        name: 'access_token',
        label: 'Access Token',
        type: 'password',
        placeholder: 'Token de acceso autorizado',
        required: true
      }
    ],
    setupSteps: [
      'Registra una aplicación en TikTok for Developers',
      'Solicita acceso a TikTok Business Messaging API',
      'Obtén tu App ID y App Secret',
      'Genera un access token autorizado',
      'Completa la configuración y activa'
    ]
  }
];

export default function Integrations() {
  const { toast } = useToast();
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [expandedPlatform, setExpandedPlatform] = useState<number | null>(null);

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

  const handleSubmit = (platform: ChatPlatform, formData: FormData) => {
    const data: any = { platform_id: platform.id };
    
    platform.fields.forEach(field => {
      const value = formData.get(field.name);
      if (value) {
        data[field.name] = value;
      }
    });

    const existingIntegration = integrations.find(i => i.platform_id === platform.id);
    
    if (existingIntegration) {
      updateIntegrationMutation.mutate({ id: existingIntegration.id, data });
    } else {
      createIntegrationMutation.mutate(data);
    }
  };

  const toggleIntegration = (integration: ChatIntegration) => {
    updateIntegrationMutation.mutate({
      id: integration.id,
      data: { is_active: !integration.is_active }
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Integraciones de Chat</h1>
        <p className="text-muted-foreground">
          Conecta tus plataformas de comunicación para gestionar todos los mensajes desde un solo lugar
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {platforms.map(platform => {
          const status = getIntegrationStatus(platform.id);
          const IconComponent = platform.icon;
          
          return (
            <Card key={platform.id} className="relative">
              <CardContent className="p-4">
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
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Configuration Form */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Configuración</h3>
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        handleSubmit(platform, new FormData(e.currentTarget));
                      }} className="space-y-4">
                        {platform.fields.map(field => {
                          const fieldKey = `${platform.id}-${field.name}`;
                          const isPassword = field.type === 'password';
                          const showPassword = showPasswords[fieldKey];
                          
                          return (
                            <div key={field.name} className="space-y-2">
                              <Label htmlFor={field.name}>{field.label}</Label>
                              <div className="relative">
                                <Input
                                  id={field.name}
                                  name={field.name}
                                  type={isPassword && !showPassword ? 'password' : 'text'}
                                  placeholder={field.placeholder}
                                  required={field.required}
                                  defaultValue={integration?.[field.name as keyof ChatIntegration] as string || ''}
                                />
                                {isPassword && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3"
                                    onClick={() => togglePasswordVisibility(fieldKey)}
                                  >
                                    {showPassword ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        
                        <Button 
                          type="submit" 
                          className="w-full"
                          disabled={createIntegrationMutation.isPending || updateIntegrationMutation.isPending}
                        >
                          {integration ? 'Actualizar Integración' : 'Crear Integración'}
                        </Button>
                      </form>
                    </div>

                    {/* Setup Guide */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Guía de Configuración</h3>
                      <div className="space-y-3">
                        {platform.setupSteps.map((step, index) => (
                          <div key={index} className="flex items-start space-x-3">
                            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center font-medium">
                              {index + 1}
                            </div>
                            <p className="text-sm text-muted-foreground">{step}</p>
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
    </div>
  );
}
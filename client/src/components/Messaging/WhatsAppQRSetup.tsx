import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  Smartphone, 
  QrCode, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw,
  Wifi,
  WifiOff,
  Clock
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

interface Integration {
  id: number;
  isConnected: boolean;
  status: string;
  lastConnectedAt?: string;
  platform: {
    id: number;
    name: string;
    displayName: string;
  };
}

interface WhatsAppQRSetupProps {
  open: boolean;
  onClose: () => void;
  integration?: Integration;
  onSuccess: () => void;
}

export default function WhatsAppQRSetup({ 
  open, 
  onClose, 
  integration,
  onSuccess 
}: WhatsAppQRSetupProps) {
  const [currentStep, setCurrentStep] = useState<'setup' | 'qr' | 'connecting' | 'connected' | 'error'>('setup');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrTimeout, setQrTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isRefreshingQR, setIsRefreshingQR] = useState(false);
  const { toast } = useToast();

  // Connect WhatsApp mutation
  const connectMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      
      return apiRequest("POST", `/api/messaging/whatsapp-qr/${integration.id}/connect`);
    },
    onSuccess: () => {
      setCurrentStep('qr');
      setQrCode(null); // Clear any previous QR
      toast({
        title: "Conectando WhatsApp",
        description: "Generando código QR...",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al conectar",
        description: error.message || "No se pudo iniciar la conexión",
        variant: "destructive",
      });
    },
  });

  // Get QR code query
  const qrQuery = useQuery({
    queryKey: [`/api/messaging/whatsapp-qr/${integration?.id}/qr`],
    enabled: false, // Manual polling
    retry: false,
  });

  // Status query
  const statusQuery = useQuery({
    queryKey: [`/api/messaging/whatsapp-qr/${integration?.id}/status`],
    enabled: false, // Manual polling
    retry: false,
  });

  // Poll QR code with timeout handling  
  const pollQRCode = async (showLoading = false) => {
    if (!integration) return;
    
    if (showLoading) setIsRefreshingQR(true);
    
    try {
      // Use fetch directly to avoid apiRequest's automatic error throwing
      const response = await fetch(`/api/messaging/whatsapp-qr/${integration.id}/qr`, {
        method: 'GET',
        credentials: 'include',
      });
      
      // Handle 202 - QR is being generated, keep polling
      if (response.status === 202) {
        if (showLoading) setIsRefreshingQR(false);
        return; // Continue polling silently
      }
      
      // Handle 404 - QR not available yet
      if (response.status === 404) {
        const data = await response.json().catch(() => ({}));
        // If we're in QR step and status is connecting/qr_required, keep polling silently
        if (currentStep === 'qr' && (data.status === 'connecting' || data.status === 'qr_required')) {
          if (showLoading) setIsRefreshingQR(false);
          return; // Continue polling silently - QR is being generated
        }
        // Only show error if not waiting for QR generation
        if (!showLoading && currentStep === 'qr') {
          return; // Still waiting, don't show error
        }
        throw new Error(`QR code not available: ${data.message || response.statusText}`);
      }
      
      // Handle other errors
      if (!response.ok) {
        throw new Error(`Failed to get QR code: ${response.statusText}`);
      }
      
      // Success - got QR code
      const data = await response.json();
      if (data.qrCode) {
        setQrCode(data.qrCode);
        setCurrentStep('qr');
        setError(null);
        
        // Set 30-second timeout for QR code
        if (qrTimeout) clearTimeout(qrTimeout);
        const timeout = setTimeout(() => {
          setError("El código QR ha expirado. Genera uno nuevo.");
          setCurrentStep('error');
        }, 30000);
        setQrTimeout(timeout);
      }
    } catch (error: any) {
      // Only show error if we're not in the process of waiting for QR
      if (currentStep !== 'qr' || showLoading) {
        console.error('Error polling QR code:', error);
        setError(error.message || "Error al obtener el código QR");
        setCurrentStep('error');
      }
    } finally {
      if (showLoading) setIsRefreshingQR(false);
    }
  };

  // Poll status with better error handling
  const pollStatus = async () => {
    if (!integration) return;
    
    try {
      const response = await apiRequest("GET", `/api/messaging/whatsapp-qr/${integration.id}/status`);
      if (!response.ok) {
        throw new Error(`Failed to get status: ${response.statusText}`);
      }
      const data = await response.json();
      
      if (data.isConnected) {
        // Clear timeout if connected
        if (qrTimeout) {
          clearTimeout(qrTimeout);
          setQrTimeout(null);
        }
        
        setCurrentStep('connected');
        setError(null);
        toast({
          title: "¡WhatsApp conectado!",
          description: "Tu cuenta de WhatsApp está lista para usar",
        });
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else if (data.status === 'connecting') {
        setCurrentStep('connecting');
      } else if (data.status === 'error') {
        setError("Error en la conexión de WhatsApp");
        setCurrentStep('error');
      }
    } catch (error: any) {
      console.error('Error polling status:', error);
      setError(error.message || "Error al verificar el estado de conexión");
      setCurrentStep('error');
    }
  };

  // Auto-polling effect
  useEffect(() => {
    if (!open || !integration) return;

    let qrInterval: NodeJS.Timeout;
    let statusInterval: NodeJS.Timeout;

    if (currentStep === 'qr') {
      // Start polling immediately
      pollQRCode(false);
      
      // Poll QR code every 1 second (faster for initial generation)
      qrInterval = setInterval(() => pollQRCode(false), 1000);
      
      // Poll status every 2 seconds to check if connected
      statusInterval = setInterval(pollStatus, 2000);
    }

    return () => {
      if (qrInterval) clearInterval(qrInterval);
      if (statusInterval) clearInterval(statusInterval);
    };
  }, [currentStep, open, integration]);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      if (integration?.isConnected) {
        setCurrentStep('connected');
      } else {
        setCurrentStep('setup');
        setQrCode(null);
        setError(null);
      }
    } else {
      // Cleanup timeouts when dialog closes
      if (qrTimeout) {
        clearTimeout(qrTimeout);
        setQrTimeout(null);
      }
    }
  }, [open, integration, qrTimeout]);

  // Disconnect mutation for better loading state management
  const disconnectMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      return apiRequest("POST", `/api/messaging/whatsapp-qr/${integration.id}/disconnect`);
    },
    onSuccess: () => {
      toast({
        title: "WhatsApp desconectado",
        description: "Tu cuenta ha sido desconectada correctamente",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error al desconectar",
        description: error.message || "No se pudo desconectar WhatsApp",
        variant: "destructive",
      });
    },
  });

  const getStepContent = () => {
    switch (currentStep) {
      case 'setup':
        return (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Smartphone className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>Conectar WhatsApp</CardTitle>
              <CardDescription>
                Conecta tu cuenta de WhatsApp para recibir y enviar mensajes desde la plataforma
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Importante:</strong> Asegúrate de tener WhatsApp Web disponible en tu teléfono. 
                  Esta función cerrará cualquier sesión activa de WhatsApp Web.
                </AlertDescription>
              </Alert>
              
              <div className="space-y-2">
                <h4 className="font-medium">Pasos a seguir:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                  <li>Haz clic en "Generar código QR"</li>
                  <li>Abre WhatsApp en tu teléfono</li>
                  <li>Ve a Configuración → WhatsApp Web</li>
                  <li>Escanea el código QR que aparecerá</li>
                  <li>Confirma la conexión en tu teléfono</li>
                </ol>
              </div>

              <Button 
                onClick={() => connectMutation.mutate()}
                disabled={connectMutation.isPending}
                className="w-full"
                data-testid="button-generate-qr"
              >
                {connectMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Generando código QR...
                  </>
                ) : (
                  <>
                    <QrCode className="h-4 w-4 mr-2" />
                    Generar código QR
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        );

      case 'qr':
        return (
          <Card>
            <CardHeader className="text-center">
              <CardTitle>Escanea el código QR</CardTitle>
              <CardDescription>
                Usa WhatsApp en tu teléfono para escanear este código
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              {qrCode ? (
                <div className="mx-auto">
                  <img 
                    src={qrCode} 
                    alt="Código QR de WhatsApp"
                    className="mx-auto border rounded-lg shadow-sm"
                    style={{ maxWidth: '256px', height: 'auto' }}
                  />
                </div>
              ) : (
                <div className="mx-auto w-64 h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-muted-foreground">Generando código QR...</p>
                  </div>
                </div>
              )}
              
              <div className="space-y-2">
                <Badge variant="secondary" className="mx-auto">
                  <WifiOff className="h-3 w-3 mr-1" />
                  Esperando conexión
                </Badge>
                <p className="text-sm text-muted-foreground">
                  El código se actualiza automáticamente cada 20 segundos
                </p>
              </div>

              <Button 
                variant="outline" 
                onClick={() => pollQRCode(true)}
                disabled={isRefreshingQR}
                data-testid="button-refresh-qr"
              >
                {isRefreshingQR ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Actualizando...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Actualizar código
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        );

      case 'connecting':
        return (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <RefreshCw className="h-6 w-6 text-blue-600 animate-spin" />
              </div>
              <CardTitle>Conectando...</CardTitle>
              <CardDescription>
                Estableciendo conexión con WhatsApp
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Badge variant="secondary">
                <Wifi className="h-3 w-3 mr-1" />
                Conectando
              </Badge>
              <p className="text-sm text-muted-foreground mt-2">
                Esto puede tomar unos segundos
              </p>
            </CardContent>
          </Card>
        );

      case 'connected':
        return (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>¡WhatsApp conectado!</CardTitle>
              <CardDescription>
                Tu cuenta está lista para recibir y enviar mensajes
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <Badge className="bg-green-100 text-green-800">
                <CheckCircle className="h-3 w-3 mr-1" />
                Conectado
              </Badge>
              
              {integration?.lastConnectedAt && (
                <p className="text-sm text-muted-foreground">
                  Conectado el {new Date(integration.lastConnectedAt).toLocaleString()}
                </p>
              )}

              <div className="space-y-2">
                <Button 
                  onClick={onSuccess}
                  className="w-full"
                  data-testid="button-start-messaging"
                >
                  Comenzar a usar mensajería
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => disconnectMutation.mutate()}
                  disabled={disconnectMutation.isPending}
                  className="w-full"
                  data-testid="button-disconnect"
                >
                  {disconnectMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Desconectando...
                    </>
                  ) : (
                    "Desconectar WhatsApp"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        );

      case 'error':
        return (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <CardTitle>Error de conexión</CardTitle>
              <CardDescription>
                Ocurrió un problema al conectar WhatsApp
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {error || "Error desconocido al conectar WhatsApp"}
                </AlertDescription>
              </Alert>
              
              <div className="space-y-2">
                <Button 
                  onClick={() => {
                    setError(null);
                    setCurrentStep('setup');
                    setQrCode(null);
                  }}
                  className="w-full"
                  data-testid="button-retry-connection"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Intentar de nuevo
                </Button>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <ErrorBoundary>
      <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-green-600" />
            WhatsApp QR
          </DialogTitle>
          <DialogDescription>
            Conecta WhatsApp escaneando el código QR con tu teléfono
          </DialogDescription>
        </DialogHeader>

        {getStepContent()}

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onClose}>
            {currentStep === 'connected' ? 'Cerrar' : 'Cancelar'}
          </Button>
        </div>
      </DialogContent>
      </Dialog>
    </ErrorBoundary>
  );
}
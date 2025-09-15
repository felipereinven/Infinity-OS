import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle2, AlertCircle, QrCode, Smartphone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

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

interface WhatsAppQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  existingIntegrations?: ChatIntegration[];
}

export default function WhatsAppQRModal({ isOpen, onClose, onSuccess, existingIntegrations = [] }: WhatsAppQRModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<'creating' | 'qr_display' | 'scanning' | 'connected' | 'error'>('creating');
  const [qrCode, setQrCode] = useState<string>('');
  const [integrationId, setIntegrationId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('creating');
      setQrCode('');
      setIntegrationId(null);
      setStatusMessage('');
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
      initializeWhatsAppWeb();
    }
  }, [isOpen]);

  const initializeWhatsAppWeb = async () => {
    try {
      setStep('creating');
      
      // Check if there's an existing WhatsApp Web QR integration
      const existingWebQRIntegration = existingIntegrations.find(i => 
        i.platformId === 1 && i.connectionType === 'web_qr'
      );

      let integration;
      
      if (existingWebQRIntegration) {
        console.log('🔄 Found existing WhatsApp Web QR integration, reactivating:', existingWebQRIntegration.id);
        setStatusMessage('Reactivando integración WhatsApp Web existente...');
        
        // Reactivate existing integration using PATCH
        const response1 = await apiRequest('PATCH', `/api/crm/chat-integrations/${existingWebQRIntegration.id}`, { 
          isActive: true,
          syncStatus: 'pending' 
        });
        
        integration = { id: existingWebQRIntegration.id };
        console.log('✅ Existing integration reactivated:', integration);
      } else {
        console.log('🔄 Creating new WhatsApp Web integration...');
        setStatusMessage('Creando integración WhatsApp Web...');
        
        // Create WhatsApp Web integration
        const response1 = await fetch('/api/whatsapp-web/integrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        });

        if (!response1.ok) {
          const errorData = await response1.text();
          console.error('❌ Failed to create integration:', response1.status, errorData);
          throw new Error(`Failed to create integration: ${response1.status} ${errorData}`);
        }

        integration = await response1.json();
        console.log('✅ Integration created:', integration);
      }

      if (!integration?.id) {
        console.error('❌ Invalid integration response:', integration);
        throw new Error('Invalid integration response - no ID received');
      }

      setIntegrationId(integration.id);
      setStatusMessage('Generando código QR...');

      // Initialize session first
      console.log(`🔄 Initializing session for integration ${integration.id}...`);
      const response2 = await fetch(`/api/whatsapp-web/${integration.id}/initialize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response2.ok) {
        const errorData = await response2.text();
        console.error('❌ Failed to initialize session:', response2.status, errorData);
        throw new Error(`Failed to initialize session: ${response2.status} ${errorData}`);
      }

      console.log('✅ Session initialized, starting QR polling...');
      
      // Start QR polling and status monitoring
      startQRPolling(integration.id);

    } catch (error: any) {
      console.error('❌ Error initializing WhatsApp Web:', error);
      setStep('error');
      setStatusMessage(error.message || 'Error al inicializar WhatsApp Web');
      toast({
        title: 'Error',
        description: 'No se pudo generar el código QR',
        variant: 'destructive'
      });
    }
  };

  // Poll QR endpoint until QR is available, then monitor status
  const startQRPolling = (id: number) => {
    console.log(`🔄 Starting QR polling for integration ${id}`);
    
    const interval = setInterval(async () => {
      try {
        // Poll QR endpoint first
        const qrResponse = await fetch(`/api/whatsapp-web/${id}/qr`);
        
        if (qrResponse.ok) {
          const qrData = await qrResponse.json();
          console.log('📋 QR polling response:', qrData);

          if (qrData.status === 'qr_ready' && qrData.qrCode) {
            // QR code is available - display it (normalize format first)
            const normalizedQrCode = formatImageSrc(qrData.qrCode);
            setQrCode(normalizedQrCode);
            setStep('qr_display');
            setStatusMessage('Escanea el código QR con tu WhatsApp');
            console.log('✅ QR code received, normalized, and displayed');
          } else if (qrData.status === 'ready') {
            // Already connected
            setStep('connected');
            setStatusMessage('¡Conectado exitosamente!');
            clearInterval(interval);
            setPollingInterval(null);
            
            // Update integration cache
            queryClient.invalidateQueries({ queryKey: ['/api/crm/chat-integrations'] });
            
            setTimeout(() => {
              onSuccess();
              onClose();
            }, 2000);
            return;
          } else {
            // Still initializing
            setStatusMessage('Generando código QR...');
            console.log(`⏳ Session still initializing: ${qrData.status}`);
          }
        }

        // Also check status for scanning progress
        const statusResponse = await fetch(`/api/whatsapp-web/${id}/status`);
        if (statusResponse.ok) {
          const status = await statusResponse.json();
          
          switch (status.status) {
            case 'authenticating':
              setStep('scanning');
              setStatusMessage('Autenticando... Por favor espera');
              break;
            case 'ready':
              setStep('connected');
              setStatusMessage('¡Conectado exitosamente!');
              clearInterval(interval);
              setPollingInterval(null);
              
              // Update integration cache
              queryClient.invalidateQueries({ queryKey: ['/api/crm/chat-integrations'] });
              
              setTimeout(() => {
                onSuccess();
                onClose();
              }, 2000);
              break;
            case 'disconnected':
              setStep('error');
              setStatusMessage('Conexión fallida. Por favor intenta de nuevo.');
              clearInterval(interval);
              setPollingInterval(null);
              break;
          }
        }
      } catch (error) {
        console.error('Error during QR/status polling:', error);
      }
    }, 2000); // Poll every 2 seconds

    setPollingInterval(interval);
  };

  const handleClose = () => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      setPollingInterval(null);
    }
    
    onClose();
  };

  const handleCancel = () => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      setPollingInterval(null);
    }
    
    // Only disconnect if user explicitly cancels and we're not connected
    if (integrationId && step !== 'connected') {
      console.log(`🧹 User cancelled - cleaning up integration ${integrationId}`);
      fetch(`/api/whatsapp-web/${integrationId}/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).catch(console.error);
    }
    
    onClose();
  };

  // Fix double prefix issue in base64 images
  const formatImageSrc = (imageData: string): string => {
    if (!imageData) return '';
    
    // Handle double prefix issue - check if it already starts with data:image/
    if (imageData.startsWith('data:image/')) {
      return imageData;
    }
    
    // If it's just base64, add the prefix
    return `data:image/png;base64,${imageData}`;
  };

  const getStepIcon = () => {
    switch (step) {
      case 'creating':
        return <Loader2 className="h-8 w-8 animate-spin text-blue-500" />;
      case 'qr_display':
        return <QrCode className="h-8 w-8 text-blue-500" />;
      case 'scanning':
        return <Smartphone className="h-8 w-8 text-yellow-500" />;
      case 'connected':
        return <CheckCircle2 className="h-8 w-8 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-8 w-8 text-red-500" />;
      default:
        return <Loader2 className="h-8 w-8 animate-spin text-blue-500" />;
    }
  };

  const getStepBadge = () => {
    switch (step) {
      case 'creating':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Preparando</Badge>;
      case 'qr_display':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Escanear QR</Badge>;
      case 'scanning':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Conectando</Badge>;
      case 'connected':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Conectado</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="secondary">Preparando</Badge>;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" data-testid="modal-whatsapp-qr">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>Conectar WhatsApp Web</span>
            {getStepBadge()}
          </DialogTitle>
          <DialogDescription>
            Conecta tu WhatsApp escaneando un código QR, igual que WhatsApp Web
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Status display */}
          <div className="flex flex-col items-center space-y-4">
            {getStepIcon()}
            <p className="text-center text-sm text-gray-600 dark:text-gray-400">
              {statusMessage}
            </p>
          </div>

          {/* QR Code display */}
          {step === 'qr_display' && (
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col items-center space-y-4">
                  {/* Debug info */}
                  {import.meta.env.DEV && (
                    <div className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded mb-4 font-mono">
                      <div>Debug: step={step}</div>
                      <div>QR exists: {qrCode ? 'YES' : 'NO'}</div>
                      <div>QR length: {qrCode?.length || 0}</div>
                      <div>QR prefix: {qrCode?.substring(0, 30) || 'null'}</div>
                    </div>
                  )}
                  
                  {qrCode ? (
                    <>
                      <div className="bg-white p-4 rounded-lg">
                        <img
                          src={formatImageSrc(qrCode)}
                          alt="WhatsApp QR Code"
                          className="w-48 h-48"
                          data-testid="img-qr-code"
                          onLoad={() => console.log('✅ QR image loaded successfully')}
                          onError={(e) => {
                            console.error('❌ QR image failed to load:', e);
                            console.error('Raw QR src:', qrCode?.substring(0, 100));
                            console.error('Formatted QR src:', formatImageSrc(qrCode)?.substring(0, 100));
                          }}
                        />
                      </div>
                      <div className="text-center space-y-2">
                        <p className="font-medium">Cómo conectar:</p>
                        <ol className="text-sm text-gray-600 dark:text-gray-400 space-y-1 text-left">
                          <li>1. Abre WhatsApp en tu teléfono</li>
                          <li>2. Ve a Configuración → Dispositivos vinculados</li>
                          <li>3. Toca "Vincular un dispositivo"</li>
                          <li>4. Escanea este código QR</li>
                        </ol>
                      </div>
                    </>
                  ) : (
                    <div className="text-center space-y-4">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Esperando código QR del servidor...
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        Si esto toma más de 30 segundos, intenta recargar la página
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Success message */}
          {step === 'connected' && (
            <Card className="border-green-200 bg-green-50 dark:bg-green-900/20">
              <CardContent className="p-6">
                <div className="text-center space-y-2">
                  <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
                  <h3 className="font-medium text-green-800 dark:text-green-200">
                    ¡WhatsApp conectado exitosamente!
                  </h3>
                  <p className="text-sm text-green-600 dark:text-green-300">
                    Ahora puedes recibir y enviar mensajes desde el CRM
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error message */}
          {step === 'error' && (
            <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
              <CardContent className="p-6">
                <div className="text-center space-y-2">
                  <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
                  <h3 className="font-medium text-red-800 dark:text-red-200">
                    Error de conexión
                  </h3>
                  <p className="text-sm text-red-600 dark:text-red-300">
                    {statusMessage}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action buttons */}
          <div className="flex justify-end space-x-3">
            {step === 'error' && (
              <Button
                onClick={initializeWhatsAppWeb}
                variant="outline"
                data-testid="button-retry-qr"
              >
                Intentar de nuevo
              </Button>
            )}
            <Button
              onClick={step === 'connected' ? handleClose : handleCancel}
              variant={step === 'connected' ? 'default' : 'outline'}
              data-testid="button-close-qr"
            >
              {step === 'connected' ? 'Finalizar' : 'Cancelar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
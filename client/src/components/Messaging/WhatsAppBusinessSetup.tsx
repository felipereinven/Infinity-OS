import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { 
  MessageSquare, 
  CheckCircle, 
  AlertCircle, 
  Building,
  ExternalLink,
  Key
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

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

interface WhatsAppBusinessSetupProps {
  open: boolean;
  onClose: () => void;
  integration?: Integration;
  onSuccess: () => void;
}

export default function WhatsAppBusinessSetup({ 
  open, 
  onClose, 
  integration,
  onSuccess 
}: WhatsAppBusinessSetupProps) {
  const [currentStep, setCurrentStep] = useState<'instructions' | 'config' | 'connecting' | 'connected'>('instructions');
  const [accessToken, setAccessToken] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [businessAccountId, setBusinessAccountId] = useState("");
  const [webhookVerifyToken, setWebhookVerifyToken] = useState("");
  const { toast } = useToast();

  // Connect WhatsApp Business mutation
  const connectMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      if (!accessToken.trim()) throw new Error("Access Token es requerido");
      if (!phoneNumberId.trim()) throw new Error("Phone Number ID es requerido");
      if (!businessAccountId.trim()) throw new Error("Business Account ID es requerido");
      
      return apiRequest("POST", `/api/messaging/whatsapp-business/${integration.id}/connect`, {
        accessToken: accessToken.trim(),
        phoneNumberId: phoneNumberId.trim(),
        businessAccountId: businessAccountId.trim(),
        webhookVerifyToken: webhookVerifyToken.trim() || undefined
      });
    },
    onMutate: () => {
      setCurrentStep('connecting');
    },
    onSuccess: () => {
      setCurrentStep('connected');
      toast({
        title: "WhatsApp Business conectado",
        description: "Tu número de negocio está ahora conectado y listo para enviar/recibir mensajes.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      setCurrentStep('config');
      toast({
        title: "Error al conectar",
        description: error.message || "No se pudo conectar WhatsApp Business",
        variant: "destructive",
      });
    },
  });

  const handleConnect = () => {
    connectMutation.mutate();
  };

  const generateWebhookToken = () => {
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    setWebhookVerifyToken(token);
  };

  const renderInstructions = () => (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Instrucciones para WhatsApp Business API
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Requisitos:</strong> Necesitas una cuenta Meta Business verificada y un número de teléfono business aprobado.
          </AlertDescription>
        </Alert>
        
        <div className="space-y-3">
          <p className="text-sm font-medium">1. Configurar Meta Business Account:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Visita: <code>business.facebook.com</code></p>
            <p className="text-sm text-muted-foreground">Crea una cuenta business y verifica tu número de teléfono</p>
          </div>
          
          <p className="text-sm font-medium">2. Crear app en Meta Developer Console:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Visita: <code>developers.facebook.com</code></p>
            <p className="text-sm text-muted-foreground">Agrega el producto "WhatsApp Business API" a tu app</p>
          </div>
          
          <p className="text-sm font-medium">3. Configurar webhook:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">URL del webhook:</p>
            <code className="text-xs break-all">{window.location.origin}/api/messaging/whatsapp-business/{integration?.id}/webhook</code>
          </div>
          
          <p className="text-sm font-medium">4. Obtener credenciales:</p>
          <p className="text-sm text-muted-foreground">
            Necesitarás el Access Token, Phone Number ID y Business Account ID.
          </p>
        </div>
        
        <Button 
          onClick={() => setCurrentStep('config')} 
          className="w-full"
          data-testid="button-start-config"
        >
          Continuar con la configuración
        </Button>
      </CardContent>
    </Card>
  );

  const renderConfig = () => (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          Configurar WhatsApp Business API
        </CardTitle>
        <CardDescription>
          Introduce las credenciales de tu Meta Business Account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="accessToken">Access Token</Label>
          <Input
            id="accessToken"
            type="password"
            placeholder="EAAxxxxxxxxxxxxxxxx"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            data-testid="input-access-token"
          />
          <p className="text-xs text-muted-foreground">
            Token de acceso de tu app Meta Developer
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="phoneNumberId">Phone Number ID</Label>
          <Input
            id="phoneNumberId"
            placeholder="123456789012345"
            value={phoneNumberId}
            onChange={(e) => setPhoneNumberId(e.target.value)}
            data-testid="input-phone-number-id"
          />
          <p className="text-xs text-muted-foreground">
            ID del número de teléfono configurado en WhatsApp Business
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="businessAccountId">Business Account ID</Label>
          <Input
            id="businessAccountId"
            placeholder="987654321098765"
            value={businessAccountId}
            onChange={(e) => setBusinessAccountId(e.target.value)}
            data-testid="input-business-account-id"
          />
          <p className="text-xs text-muted-foreground">
            ID de tu cuenta Meta Business
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="webhookVerifyToken">Webhook Verify Token</Label>
          <div className="flex gap-2">
            <Input
              id="webhookVerifyToken"
              placeholder="token_de_verificacion"
              value={webhookVerifyToken}
              onChange={(e) => setWebhookVerifyToken(e.target.value)}
              data-testid="input-webhook-token"
            />
            <Button 
              type="button"
              variant="outline"
              onClick={generateWebhookToken}
              data-testid="button-generate-token"
            >
              Generar
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Token para verificar webhooks (opcional, se generará automáticamente)
          </p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Asegúrate de configurar la URL del webhook en tu Meta Developer Console antes de conectar.
          </AlertDescription>
        </Alert>
        
        <div className="flex gap-2">
          <Button 
            onClick={() => setCurrentStep('instructions')} 
            variant="outline" 
            className="flex-1"
            data-testid="button-back"
          >
            Volver
          </Button>
          <Button 
            onClick={handleConnect}
            disabled={!accessToken.trim() || !phoneNumberId.trim() || !businessAccountId.trim() || connectMutation.isPending}
            className="flex-1"
            data-testid="button-connect"
          >
            {connectMutation.isPending ? "Conectando..." : "Conectar"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderConnecting = () => (
    <Card className="mb-4">
      <CardContent className="pt-6">
        <div className="text-center space-y-4">
          <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <MessageSquare className="h-6 w-6 text-green-600 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold">Conectando WhatsApp Business...</h3>
            <p className="text-sm text-muted-foreground">
              Verificando credenciales y configurando webhooks
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderConnected = () => (
    <Card className="mb-4">
      <CardContent className="pt-6">
        <div className="text-center space-y-4">
          <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h3 className="font-semibold text-green-600">¡WhatsApp Business conectado exitosamente!</h3>
            <p className="text-sm text-muted-foreground">
              Tu número de negocio está ahora conectado y listo para enviar/recibir mensajes a través de la API oficial.
            </p>
          </div>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Los mensajes de WhatsApp Business aparecerán automáticamente en tu bandeja unificada.
            </AlertDescription>
          </Alert>
        </div>
      </CardContent>
    </Card>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'instructions':
        return renderInstructions();
      case 'config':
        return renderConfig();
      case 'connecting':
        return renderConnecting();
      case 'connected':
        return renderConnected();
      default:
        return renderInstructions();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Configurar WhatsApp Business API
          </DialogTitle>
          <DialogDescription>
            Conecta tu número de WhatsApp Business para enviar y recibir mensajes profesionales
          </DialogDescription>
        </DialogHeader>

        {renderCurrentStep()}

        <div className="flex justify-end gap-2 pt-4 border-t">
          {currentStep === 'connected' ? (
            <Button onClick={onClose} data-testid="button-close">
              Cerrar
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose} data-testid="button-cancel">
              Cancelar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
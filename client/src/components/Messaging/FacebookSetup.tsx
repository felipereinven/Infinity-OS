import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { 
  Facebook, 
  CheckCircle, 
  AlertCircle, 
  MessageCircle,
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

interface FacebookSetupProps {
  open: boolean;
  onClose: () => void;
  integration?: Integration;
  onSuccess: () => void;
}

export default function FacebookSetup({ 
  open, 
  onClose, 
  integration,
  onSuccess 
}: FacebookSetupProps) {
  const [currentStep, setCurrentStep] = useState<'instructions' | 'config' | 'connecting' | 'connected'>('instructions');
  const [accessToken, setAccessToken] = useState("");
  const [pageId, setPageId] = useState("");
  const [appId, setAppId] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const { toast } = useToast();

  // Connect Facebook Messenger mutation
  const connectMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      if (!accessToken.trim()) throw new Error("Access Token es requerido");
      if (!pageId.trim()) throw new Error("Page ID es requerido");
      if (!appId.trim()) throw new Error("App ID es requerido");
      
      return apiRequest("POST", `/api/messaging/facebook/${integration.id}/connect`, {
        accessToken: accessToken.trim(),
        pageId: pageId.trim(),
        appId: appId.trim(),
        appSecret: appSecret.trim()
      });
    },
    onMutate: () => {
      setCurrentStep('connecting');
    },
    onSuccess: () => {
      setCurrentStep('connected');
      toast({
        title: "Facebook Messenger conectado",
        description: "Tu página de Facebook está ahora conectada y lista para recibir mensajes.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      setCurrentStep('config');
      toast({
        title: "Error al conectar",
        description: error.message || "No se pudo conectar Facebook Messenger",
        variant: "destructive",
      });
    },
  });

  const handleConnect = () => {
    connectMutation.mutate();
  };

  const renderInstructions = () => (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Facebook className="h-5 w-5" />
          Instrucciones para Facebook Messenger
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Requisitos:</strong> Necesitas una página de Facebook Business y acceso a Meta Developer Console.
          </AlertDescription>
        </Alert>
        
        <div className="space-y-3">
          <p className="text-sm font-medium">1. Crear una página de Facebook Business:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Visita: <code>facebook.com/pages/create</code></p>
            <p className="text-sm text-muted-foreground">Crea una página para tu negocio</p>
          </div>
          
          <p className="text-sm font-medium">2. Configurar app en Meta Developer Console:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Visita: <code>developers.facebook.com</code></p>
            <p className="text-sm text-muted-foreground">Crea una app y agrega el producto "Messenger"</p>
          </div>
          
          <p className="text-sm font-medium">3. Configurar webhook:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">URL del webhook:</p>
            <code className="text-xs break-all">{window.location.origin}/api/messaging/facebook/{integration?.id}/webhook</code>
          </div>
          
          <p className="text-sm font-medium">4. Obtener credenciales:</p>
          <p className="text-sm text-muted-foreground">
            Necesitarás el Page Access Token, Page ID, App ID y App Secret.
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
          Configurar Facebook Messenger
        </CardTitle>
        <CardDescription>
          Introduce las credenciales de tu página de Facebook
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="accessToken">Page Access Token</Label>
          <Input
            id="accessToken"
            type="password"
            placeholder="EAAxxxxxxxxxxxxxxxx"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            data-testid="input-access-token"
          />
          <p className="text-xs text-muted-foreground">
            Token de acceso de tu página de Facebook
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="pageId">Page ID</Label>
          <Input
            id="pageId"
            placeholder="123456789012345"
            value={pageId}
            onChange={(e) => setPageId(e.target.value)}
            data-testid="input-page-id"
          />
          <p className="text-xs text-muted-foreground">
            ID numérico de tu página de Facebook
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="appId">App ID</Label>
          <Input
            id="appId"
            placeholder="987654321098765"
            value={appId}
            onChange={(e) => setAppId(e.target.value)}
            data-testid="input-app-id"
          />
          <p className="text-xs text-muted-foreground">
            ID de tu aplicación en Meta Developer Console
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="appSecret">App Secret</Label>
          <Input
            id="appSecret"
            type="password"
            placeholder="abc123def456..."
            value={appSecret}
            onChange={(e) => setAppSecret(e.target.value)}
            data-testid="input-app-secret"
          />
          <p className="text-xs text-muted-foreground">
            Secreto de tu aplicación (opcional, para verificación de webhooks)
          </p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Asegúrate de haber configurado el webhook en tu aplicación Meta antes de conectar.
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
            disabled={!accessToken.trim() || !pageId.trim() || !appId.trim() || connectMutation.isPending}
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
          <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <Facebook className="h-6 w-6 text-blue-600 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold">Conectando Facebook Messenger...</h3>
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
            <h3 className="font-semibold text-green-600">¡Facebook Messenger conectado exitosamente!</h3>
            <p className="text-sm text-muted-foreground">
              Tu página de Facebook está ahora conectada y lista para recibir mensajes.
            </p>
          </div>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Los mensajes de Facebook Messenger aparecerán automáticamente en tu bandeja unificada.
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
            <Facebook className="h-5 w-5" />
            Configurar Facebook Messenger
          </DialogTitle>
          <DialogDescription>
            Conecta tu página de Facebook para gestionar mensajes directamente desde tu CRM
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
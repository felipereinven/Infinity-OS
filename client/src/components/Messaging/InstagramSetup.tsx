import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { 
  Instagram, 
  CheckCircle, 
  AlertCircle, 
  ExternalLink,
  Key,
  Settings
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

interface InstagramSetupProps {
  open: boolean;
  onClose: () => void;
  integration?: Integration;
  onSuccess: () => void;
}

export default function InstagramSetup({ 
  open, 
  onClose, 
  integration,
  onSuccess 
}: InstagramSetupProps) {
  const [currentStep, setCurrentStep] = useState<'instructions' | 'config' | 'oauth' | 'connecting' | 'connected'>('instructions');
  const [appId, setAppId] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [oauthUrl, setOauthUrl] = useState("");
  const [authCode, setAuthCode] = useState("");
  const { toast } = useToast();

  const redirectUri = `${window.location.origin}/messaging/instagram/callback`;

  // Generate OAuth URL mutation
  const generateOAuthMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      if (!appId.trim()) throw new Error("App ID es requerido");
      
      const response = await apiRequest("GET", `/api/messaging/instagram/oauth?appId=${encodeURIComponent(appId.trim())}&redirectUri=${encodeURIComponent(redirectUri)}&integrationId=${integration.id}`);
      return response;
    },
    onSuccess: (data) => {
      setOauthUrl(data.oauthUrl);
      setCurrentStep('oauth');
      toast({
        title: "URL de autorización generada",
        description: "Haz clic en el enlace para autorizar tu cuenta de Instagram.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al generar autorización",
        description: error.message || "No se pudo generar la URL de autorización",
        variant: "destructive",
      });
    },
  });

  // Connect Instagram mutation
  const connectMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      if (!authCode.trim()) throw new Error("Código de autorización es requerido");
      if (!appId.trim()) throw new Error("App ID es requerido");
      if (!appSecret.trim()) throw new Error("App Secret es requerido");
      
      return apiRequest("POST", `/api/messaging/instagram/${integration.id}/connect`, {
        code: authCode.trim(),
        appId: appId.trim(),
        appSecret: appSecret.trim(),
        redirectUri
      });
    },
    onMutate: () => {
      setCurrentStep('connecting');
    },
    onSuccess: (data) => {
      setCurrentStep('connected');
      toast({
        title: "Instagram conectado",
        description: `Cuenta @${data.username} conectada exitosamente.`,
      });
      onSuccess();
    },
    onError: (error: any) => {
      setCurrentStep('oauth');
      toast({
        title: "Error al conectar",
        description: error.message || "No se pudo conectar la cuenta de Instagram",
        variant: "destructive",
      });
    },
  });

  const handleGenerateOAuth = () => {
    generateOAuthMutation.mutate();
  };

  const handleConnect = () => {
    connectMutation.mutate();
  };

  const openInstagramAuth = () => {
    if (oauthUrl) {
      window.open(oauthUrl, '_blank', 'width=600,height=700');
    }
  };

  const renderInstructions = () => (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Instagram className="h-5 w-5" />
          Instrucciones para configurar Instagram Business
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Requisitos:</strong> Necesitas una cuenta de Instagram Business y acceso a Meta Developer Console.
          </AlertDescription>
        </Alert>
        
        <div className="space-y-3">
          <p className="text-sm font-medium">1. Crear una app en Meta Developer Console:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Visita: <code>developers.facebook.com</code></p>
            <p className="text-sm text-muted-foreground">Crea una nueva app con productos "Instagram Basic Display" e "Instagram Messaging"</p>
          </div>
          
          <p className="text-sm font-medium">2. Configurar OAuth Redirect URI:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Agregar esta URI en la configuración de tu app:</p>
            <code className="text-xs break-all">{redirectUri}</code>
          </div>
          
          <p className="text-sm font-medium">3. Obtener credenciales:</p>
          <p className="text-sm text-muted-foreground">
            Necesitarás el App ID y App Secret de tu aplicación Meta.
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
          Configurar credenciales de Instagram
        </CardTitle>
        <CardDescription>
          Introduce las credenciales de tu app de Meta Developer
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="appId">App ID</Label>
          <Input
            id="appId"
            placeholder="123456789012345"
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
            Secreto de tu aplicación (mantenlo privado)
          </p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Asegúrate de que tu app Meta tenga configurada la URI de redirección correcta.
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
            onClick={handleGenerateOAuth}
            disabled={!appId.trim() || !appSecret.trim() || generateOAuthMutation.isPending}
            className="flex-1"
            data-testid="button-generate-oauth"
          >
            {generateOAuthMutation.isPending ? "Generando..." : "Continuar"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderOAuth = () => (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Instagram className="h-5 w-5" />
          Autorizar cuenta de Instagram
        </CardTitle>
        <CardDescription>
          Autoriza el acceso a tu cuenta de Instagram Business
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <p className="text-sm">
            1. Haz clic en el botón de abajo para abrir la ventana de autorización de Instagram
          </p>
          
          <Button 
            onClick={openInstagramAuth}
            className="w-full"
            data-testid="button-open-instagram-auth"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Autorizar con Instagram
          </Button>
          
          <p className="text-sm">
            2. Después de autorizar, copia el código que aparece en la URL de redirección:
          </p>
          
          <div className="space-y-2">
            <Label htmlFor="authCode">Código de autorización</Label>
            <Input
              id="authCode"
              placeholder="AQD..."
              value={authCode}
              onChange={(e) => setAuthCode(e.target.value)}
              data-testid="input-auth-code"
            />
            <p className="text-xs text-muted-foreground">
              Pégalo aquí después de autorizar en Instagram
            </p>
          </div>
        </div>
        
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Si no se abre la ventana, revisa que tu navegador no esté bloqueando pop-ups.
          </AlertDescription>
        </Alert>
        
        <div className="flex gap-2">
          <Button 
            onClick={() => setCurrentStep('config')} 
            variant="outline" 
            className="flex-1"
            data-testid="button-back-oauth"
          >
            Volver
          </Button>
          <Button 
            onClick={handleConnect}
            disabled={!authCode.trim() || connectMutation.isPending}
            className="flex-1"
            data-testid="button-connect-instagram"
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
          <div className="mx-auto w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center">
            <Instagram className="h-6 w-6 text-pink-600 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold">Conectando Instagram...</h3>
            <p className="text-sm text-muted-foreground">
              Validando credenciales y configurando webhooks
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
            <h3 className="font-semibold text-green-600">¡Instagram conectado exitosamente!</h3>
            <p className="text-sm text-muted-foreground">
              Tu cuenta de Instagram Business está ahora conectada y lista para recibir mensajes.
            </p>
          </div>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Los mensajes directos de Instagram aparecerán automáticamente en tu bandeja unificada.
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
      case 'oauth':
        return renderOAuth();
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
            <Instagram className="h-5 w-5" />
            Configurar Instagram Business
          </DialogTitle>
          <DialogDescription>
            Conecta tu cuenta de Instagram Business para gestionar mensajes directamente desde tu CRM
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
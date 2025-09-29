import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { 
  Send, 
  CheckCircle, 
  AlertCircle, 
  Bot,
  ExternalLink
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

interface TelegramBotSetupProps {
  open: boolean;
  onClose: () => void;
  integration?: Integration;
  onSuccess: () => void;
}

export default function TelegramBotSetup({ 
  open, 
  onClose, 
  integration,
  onSuccess 
}: TelegramBotSetupProps) {
  const [currentStep, setCurrentStep] = useState<'instructions' | 'config' | 'connecting' | 'connected'>('instructions');
  const [botToken, setBotToken] = useState("");
  const [botUsername, setBotUsername] = useState("");
  const { toast } = useToast();

  // Connect Telegram bot mutation
  const connectMutation = useMutation({
    mutationFn: async () => {
      if (!integration) throw new Error("No integration provided");
      if (!botToken.trim()) throw new Error("Bot Token es requerido");
      if (!botUsername.trim()) throw new Error("Bot Username es requerido");
      
      return apiRequest("POST", `/api/messaging/telegram/${integration.id}/connect`, {
        botToken: botToken.trim(),
        botUsername: botUsername.trim().replace('@', '') // Remove @ if present
      });
    },
    onMutate: () => {
      setCurrentStep('connecting');
    },
    onSuccess: () => {
      setCurrentStep('connected');
      toast({
        title: "Bot de Telegram conectado",
        description: "Tu bot está ahora conectado y listo para recibir mensajes.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      setCurrentStep('config');
      toast({
        title: "Error al conectar bot",
        description: error.message || "No se pudo conectar el bot de Telegram",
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
          <Bot className="h-5 w-5" />
          Instrucciones para configurar tu Bot de Telegram
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <p className="text-sm font-medium">1. Crear un bot con BotFather:</p>
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Envía estos comandos a @BotFather en Telegram:</p>
            <code className="text-sm">
              /newbot<br/>
              [Nombre de tu bot]<br/>
              [username_del_bot]
            </code>
          </div>
          
          <p className="text-sm font-medium">2. Obtener el Token:</p>
          <p className="text-sm text-muted-foreground">
            BotFather te dará un token que luce así: <code>123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11</code>
          </p>
          
          <p className="text-sm font-medium">3. Configurar el bot:</p>
          <p className="text-sm text-muted-foreground">
            Copia el token y username (sin @) en los campos de abajo.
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
          <Send className="h-5 w-5" />
          Configurar Bot de Telegram
        </CardTitle>
        <CardDescription>
          Introduce los datos de tu bot de Telegram
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="botToken">Bot Token</Label>
          <Input
            id="botToken"
            type="password"
            placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
            value={botToken}
            onChange={(e) => setBotToken(e.target.value)}
            data-testid="input-bot-token"
          />
          <p className="text-xs text-muted-foreground">
            Token proporcionado por @BotFather
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="botUsername">Bot Username</Label>
          <Input
            id="botUsername"
            placeholder="mi_bot_de_viajes"
            value={botUsername}
            onChange={(e) => setBotUsername(e.target.value)}
            data-testid="input-bot-username"
          />
          <p className="text-xs text-muted-foreground">
            Username del bot (sin @)
          </p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Una vez conectado, los mensajes enviados a tu bot aparecerán automáticamente en tu bandeja unificada.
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
            disabled={!botToken.trim() || !botUsername.trim() || connectMutation.isPending}
            className="flex-1"
            data-testid="button-connect"
          >
            {connectMutation.isPending ? "Conectando..." : "Conectar Bot"}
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
            <Send className="h-6 w-6 text-blue-600 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold">Conectando bot...</h3>
            <p className="text-sm text-muted-foreground">
              Verificando credenciales y configurando webhook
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
            <h3 className="font-semibold text-green-600">¡Bot conectado exitosamente!</h3>
            <p className="text-sm text-muted-foreground">
              Tu bot @{botUsername} está ahora activo y listo para recibir mensajes.
            </p>
          </div>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Los usuarios pueden encontrar tu bot buscando @{botUsername} en Telegram.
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
            <Send className="h-5 w-5" />
            Configurar Bot de Telegram
          </DialogTitle>
          <DialogDescription>
            Conecta un bot de Telegram para recibir mensajes directamente en tu bandeja unificada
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
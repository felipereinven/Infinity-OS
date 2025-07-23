import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, Smartphone, AlertTriangle, Check, Copy } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface TFAStatus {
  tfaEnabled: boolean;
  hasTrustedDevices: boolean;
}

interface TFASetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export default function TFASection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [setupData, setSetupData] = useState<TFASetup | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  // Query TFA status
  const { data: tfaStatus, isLoading } = useQuery<TFAStatus>({
    queryKey: ["/api/tfa/status"],
  });

  // Setup TFA mutation
  const setupMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/tfa/setup");
      if (!response.ok) {
        throw new Error("Failed to setup TFA");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setSetupData(data);
      setIsSetupMode(true);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo configurar la autenticación de dos factores.",
        variant: "destructive",
      });
    },
  });

  // Enable TFA mutation
  const enableMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/tfa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secret: setupData?.secret,
          token: verificationCode,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to enable TFA");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "TFA Habilitado",
        description: "La autenticación de dos factores se ha habilitado correctamente.",
      });
      setIsSetupMode(false);
      setSetupData(null);
      setVerificationCode("");
      queryClient.invalidateQueries({ queryKey: ["/api/tfa/status"] });
    },
    onError: () => {
      toast({
        title: "Código Inválido",
        description: "El código de verificación es incorrecto. Inténtalo de nuevo.",
        variant: "destructive",
      });
    },
  });

  // Disable TFA mutation
  const disableMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/tfa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          token: disableCode,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to disable TFA");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "TFA Deshabilitado",
        description: "La autenticación de dos factores se ha deshabilitado.",
      });
      setCurrentPassword("");
      setDisableCode("");
      queryClient.invalidateQueries({ queryKey: ["/api/tfa/status"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo deshabilitar TFA. Verifica tu contraseña y código.",
        variant: "destructive",
      });
    },
  });

  const handleSetup = () => {
    setupMutation.mutate();
  };

  const handleEnable = (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCode.length === 6) {
      enableMutation.mutate();
    }
  };

  const handleDisable = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPassword && disableCode.length === 6) {
      disableMutation.mutate();
    }
  };

  const copyBackupCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    toast({
      title: "Copiado",
      description: "Código de respaldo copiado al portapapeles.",
    });
  };

  if (isLoading) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Autenticación de Dos Factores (TFA)
          </CardTitle>
          <CardDescription>
            Agrega una capa extra de seguridad a tu cuenta requiriendo un código de tu teléfono además de tu contraseña.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Estado:</span>
              <Badge variant={tfaStatus?.tfaEnabled ? "default" : "secondary"}>
                {tfaStatus?.tfaEnabled ? "Habilitado" : "Deshabilitado"}
              </Badge>
            </div>
          </div>

          {!tfaStatus?.tfaEnabled && !isSetupMode && (
            <div>
              <Alert>
                <Smartphone className="h-4 w-4" />
                <AlertDescription>
                  Recomendamos habilitar TFA para proteger tu cuenta. Necesitarás una aplicación de autenticación como Google Authenticator o Authy.
                </AlertDescription>
              </Alert>
              <Button 
                onClick={handleSetup} 
                className="mt-4"
                disabled={setupMutation.isPending}
              >
                {setupMutation.isPending ? "Configurando..." : "Habilitar TFA"}
              </Button>
            </div>
          )}

          {isSetupMode && setupData && (
            <div className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Escanea el código QR con tu aplicación de autenticación y luego ingresa el código de 6 dígitos para confirmar.
                </AlertDescription>
              </Alert>

              <div className="text-center">
                <img 
                  src={setupData.qrCode} 
                  alt="QR Code for TFA setup" 
                  className="mx-auto border rounded-lg"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Si no puedes escanear el código, ingresa manualmente: {setupData.secret}
                </p>
              </div>

              <form onSubmit={handleEnable} className="space-y-4">
                <div>
                  <Label htmlFor="verification-code">Código de Verificación</Label>
                  <Input
                    id="verification-code"
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="123456"
                    maxLength={6}
                    className="text-center"
                  />
                </div>
                <div className="flex gap-2">
                  <Button 
                    type="submit" 
                    disabled={verificationCode.length !== 6 || enableMutation.isPending}
                  >
                    {enableMutation.isPending ? "Verificando..." : "Confirmar"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsSetupMode(false);
                      setSetupData(null);
                      setVerificationCode("");
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>

              {setupData.backupCodes && (
                <div className="mt-4">
                  <Label>Códigos de Respaldo</Label>
                  <p className="text-xs text-gray-500 mb-2">
                    Guarda estos códigos en un lugar seguro. Puedes usarlos si pierdes acceso a tu dispositivo.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {setupData.backupCodes.map((code, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                        <code className="text-sm font-mono flex-1">{code}</code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyBackupCode(code)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tfaStatus?.tfaEnabled && (
            <div className="space-y-4">
              <Alert>
                <Check className="h-4 w-4" />
                <AlertDescription>
                  TFA está habilitado y protegiendo tu cuenta.
                </AlertDescription>
              </Alert>

              <form onSubmit={handleDisable} className="space-y-4">
                <div>
                  <Label htmlFor="current-password">Contraseña Actual</Label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                  />
                </div>
                <div>
                  <Label htmlFor="disable-code">Código de Verificación</Label>
                  <Input
                    id="disable-code"
                    type="text"
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="123456"
                    maxLength={6}
                    className="text-center"
                  />
                </div>
                <Button 
                  type="submit" 
                  variant="destructive"
                  disabled={!currentPassword || disableCode.length !== 6 || disableMutation.isPending}
                >
                  {disableMutation.isPending ? "Deshabilitando..." : "Deshabilitar TFA"}
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
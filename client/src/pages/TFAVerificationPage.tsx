import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Shield, AlertTriangle } from "lucide-react";

export default function TFAVerificationPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!code.trim()) {
      setError("Por favor, ingresa el código de verificación");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      const response = await fetch("/api/tfa/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: code.trim(),
          rememberDevice,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Verificación exitosa",
          description: "Has iniciado sesión correctamente.",
        });
        // Invalidate queries to refresh user state
        await queryClient.invalidateQueries({ queryKey: ["/api/user/current"] });
        // Small delay to ensure queries refresh
        setTimeout(() => {
          setLocation("/dashboard");
        }, 100);
      } else {
        const data = await response.json();
        setError(data.message || "Código de verificación inválido");
      }
    } catch (error) {
      setError("Error de conexión. Por favor, intenta de nuevo.");
      console.error("TFA verification error:", error);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleBackupCode = () => {
    // TODO: Implementar lógica para códigos de respaldo
    toast({
      title: "Códigos de respaldo",
      description: "Función próximamente disponible",
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center">
            <Shield className="h-8 w-8 text-primary-600 dark:text-primary-400" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-gray-100">
            Verificación de Seguridad
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Ingresa el código de 6 dígitos de tu aplicación de autenticación
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-center">Código de Verificación</CardTitle>
            <CardDescription className="text-center">
              Abre tu aplicación de autenticación (Google Authenticator, Authy, etc.) e ingresa el código actual
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div>
                <Label htmlFor="code">Código de Verificación</Label>
                <Input
                  id="code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="text-center text-2xl tracking-widest"
                  maxLength={6}
                  autoComplete="one-time-code"
                  autoFocus
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  checked={rememberDevice}
                  onCheckedChange={setRememberDevice}
                />
                <Label htmlFor="remember" className="text-sm text-gray-600 dark:text-gray-400">
                  Recordar este dispositivo por 30 días
                </Label>
              </div>

              <div className="space-y-3">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isVerifying || code.length !== 6}
                >
                  {isVerifying ? "Verificando..." : "Verificar"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleBackupCode}
                >
                  Usar código de respaldo
                </Button>
              </div>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => setLocation("/auth")}
                className="text-sm text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300"
              >
                ← Volver al inicio de sesión
              </button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Si no tienes acceso a tu aplicación de autenticación, contacta al administrador del sistema.
          </p>
        </div>
      </div>
    </div>
  );
}
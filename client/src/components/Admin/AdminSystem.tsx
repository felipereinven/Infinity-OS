import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Settings, 
  Database, 
  Shield, 
  Mail, 
  Bell,
  Server,
  Download,
  Upload,
  Trash2,
  RefreshCw
} from "lucide-react";

interface SystemConfig {
  siteName: string;
  siteDescription: string;
  adminEmail: string;
  enableRegistration: boolean;
  enableEmailNotifications: boolean;
  maintenanceMode: boolean;
  backupFrequency: string;
  maxFileSize: number;
  allowedFileTypes: string[];
}

export default function AdminSystem() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("general");

  // Get system configuration
  const { data: config, isLoading } = useQuery<SystemConfig>({
    queryKey: ["/api/admin/system/config"],
  });

  // Update system configuration
  const updateConfigMutation = useMutation({
    mutationFn: async (newConfig: Partial<SystemConfig>) => {
      const response = await fetch("/api/admin/system/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newConfig),
      });
      if (!response.ok) throw new Error("Failed to update configuration");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system/config"] });
      toast({ title: "Configuración actualizada exitosamente" });
    },
  });

  // Create database backup
  const createBackupMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/admin/system/backup", {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to create backup");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Backup creado exitosamente" });
    },
  });

  // Clear system cache
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/admin/system/cache", {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to clear cache");
    },
    onSuccess: () => {
      toast({ title: "Caché limpiado exitosamente" });
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="h-5 w-5" />
            <span>Configuración del Sistema</span>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Administra la configuración global del sistema
          </p>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="security">Seguridad</TabsTrigger>
          <TabsTrigger value="backup">Backup</TabsTrigger>
          <TabsTrigger value="maintenance">Mantenimiento</TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>Configuración General</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="siteName">Nombre del Sistema</Label>
                    <Input 
                      id="siteName" 
                      defaultValue={config?.siteName || "Infinity TravelOS"}
                      placeholder="Infinity TravelOS"
                    />
                  </div>
                  <div>
                    <Label htmlFor="adminEmail">Email del Administrador</Label>
                    <Input 
                      id="adminEmail" 
                      type="email"
                      defaultValue={config?.adminEmail || ""}
                      placeholder="admin@empresa.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxFileSize">Tamaño Máximo de Archivo (MB)</Label>
                    <Input 
                      id="maxFileSize" 
                      type="number"
                      defaultValue={config?.maxFileSize || 10}
                      placeholder="10"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="siteDescription">Descripción del Sistema</Label>
                    <Textarea 
                      id="siteDescription" 
                      defaultValue={config?.siteDescription || ""}
                      placeholder="Sistema de gestión para agencias de viaje"
                      className="min-h-[100px]"
                    />
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Permitir Registro</Label>
                        <p className="text-sm text-muted-foreground">
                          Permite que nuevos usuarios se registren
                        </p>
                      </div>
                      <Switch 
                        checked={config?.enableRegistration || false}
                        onCheckedChange={(checked) => 
                          updateConfigMutation.mutate({ enableRegistration: checked })
                        }
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Notificaciones por Email</Label>
                        <p className="text-sm text-muted-foreground">
                          Envía notificaciones automáticas por email
                        </p>
                      </div>
                      <Switch 
                        checked={config?.enableEmailNotifications || false}
                        onCheckedChange={(checked) => 
                          updateConfigMutation.mutate({ enableEmailNotifications: checked })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button onClick={() => updateConfigMutation.mutate({})}>
                  Guardar Configuración
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="h-5 w-5" />
                  <span>Configuración de Seguridad</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <Label>Configuración de Contraseñas</Label>
                      <div className="space-y-2 mt-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Longitud mínima: 8 caracteres</span>
                          <Switch checked={true} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Requiere números</span>
                          <Switch checked={true} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Requiere símbolos</span>
                          <Switch checked={false} />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label>Configuración de Sesión</Label>
                      <div className="space-y-2 mt-2">
                        <div>
                          <Label htmlFor="sessionTimeout">Tiempo de Sesión (minutos)</Label>
                          <Input id="sessionTimeout" type="number" defaultValue="30" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Forzar logout en múltiples dispositivos</span>
                          <Switch checked={false} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Autenticación de Dos Factores</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Requiere 2FA para Administradores</Label>
                    <p className="text-sm text-muted-foreground">
                      Obliga a los administradores a usar autenticación de dos factores
                    </p>
                  </div>
                  <Switch checked={false} />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Backup Settings */}
        <TabsContent value="backup">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Database className="h-5 w-5" />
                  <span>Gestión de Backups</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="backupFrequency">Frecuencia de Backup Automático</Label>
                      <select 
                        id="backupFrequency" 
                        className="w-full mt-1 p-2 border rounded-md"
                        defaultValue={config?.backupFrequency || "daily"}
                      >
                        <option value="hourly">Cada hora</option>
                        <option value="daily">Diario</option>
                        <option value="weekly">Semanal</option>
                        <option value="monthly">Mensual</option>
                        <option value="disabled">Deshabilitado</option>
                      </select>
                    </div>
                    
                    <div className="space-y-2">
                      <Button 
                        onClick={() => createBackupMutation.mutate()}
                        disabled={createBackupMutation.isPending}
                        className="w-full"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        {createBackupMutation.isPending ? "Creando..." : "Crear Backup Manual"}
                      </Button>
                      
                      <Button variant="outline" className="w-full">
                        <Upload className="h-4 w-4 mr-2" />
                        Restaurar desde Backup
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label>Backups Recientes</Label>
                      <div className="space-y-2 mt-2">
                        <div className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="text-sm font-medium">backup_2024_01_15.sql</div>
                            <div className="text-xs text-muted-foreground">15/01/2024 - 2.3MB</div>
                          </div>
                          <div className="flex space-x-1">
                            <Button size="sm" variant="outline">
                              <Download className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="text-sm font-medium">backup_2024_01_14.sql</div>
                            <div className="text-xs text-muted-foreground">14/01/2024 - 2.1MB</div>
                          </div>
                          <div className="flex space-x-1">
                            <Button size="sm" variant="outline">
                              <Download className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Maintenance */}
        <TabsContent value="maintenance">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Server className="h-5 w-5" />
                  <span>Mantenimiento del Sistema</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Modo Mantenimiento</Label>
                        <p className="text-sm text-muted-foreground">
                          Deshabilita el acceso para todos los usuarios excepto administradores
                        </p>
                      </div>
                      <Switch 
                        checked={config?.maintenanceMode || false}
                        onCheckedChange={(checked) => 
                          updateConfigMutation.mutate({ maintenanceMode: checked })
                        }
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Button 
                        onClick={() => clearCacheMutation.mutate()}
                        disabled={clearCacheMutation.isPending}
                        variant="outline"
                        className="w-full"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        {clearCacheMutation.isPending ? "Limpiando..." : "Limpiar Caché del Sistema"}
                      </Button>
                      
                      <Button variant="outline" className="w-full">
                        <Database className="h-4 w-4 mr-2" />
                        Optimizar Base de Datos
                      </Button>
                      
                      <Button variant="outline" className="w-full">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Limpiar Archivos Temporales
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label>Estado del Sistema</Label>
                      <div className="space-y-2 mt-2">
                        <div className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">Base de Datos</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-sm text-green-600">Conectada</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">Almacenamiento</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-sm text-green-600">75% libre</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">Email Service</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-sm text-green-600">Operativo</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
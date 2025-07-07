import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Database, 
  Download, 
  Trash2, 
  CheckCircle, 
  HardDrive,
  Shield,
  Activity,
  FileArchive,
  Settings
} from "lucide-react";

export default function SystemAdmin() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});

  const setLoading = (key: string, loading: boolean) => {
    setIsLoading(prev => ({ ...prev, [key]: loading }));
  };

  const backupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/backup", {});
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Backup Creado",
        description: "El backup de la base de datos se creó exitosamente",
      });
      setLoading("backup", false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear el backup",
        variant: "destructive",
      });
      setLoading("backup", false);
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/export", {});
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Exportación Completa",
        description: "Los datos se exportaron exitosamente",
      });
      setLoading("export", false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo exportar los datos",
        variant: "destructive",
      });
      setLoading("export", false);
    },
  });

  const cleanupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/cleanup", {});
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Limpieza Completa",
        description: "Los datos antiguos se eliminaron exitosamente",
      });
      setLoading("cleanup", false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo completar la limpieza",
        variant: "destructive",
      });
      setLoading("cleanup", false);
    },
  });

  const integrityMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("GET", "/api/admin/integrity", {});
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Validación Completa",
        description: "La integridad de los datos fue validada exitosamente",
      });
      setLoading("integrity", false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo validar la integridad de los datos",
        variant: "destructive",
      });
      setLoading("integrity", false);
    },
  });

  const handleBackup = () => {
    setLoading("backup", true);
    backupMutation.mutate();
  };

  const handleExport = () => {
    setLoading("export", true);
    exportMutation.mutate();
  };

  const handleCleanup = () => {
    setLoading("cleanup", true);
    cleanupMutation.mutate();
  };

  const handleIntegrity = () => {
    setLoading("integrity", true);
    integrityMutation.mutate();
  };

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <div className="flex items-center">
              <Settings className="h-8 w-8 text-primary-500 mr-3" />
              <div>
                <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
                  Administración del Sistema
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Gestión avanzada de base de datos y mantenimiento del sistema
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              <Activity className="h-3 w-3 mr-1" />
              Sistema Activo
            </Badge>
          </div>
        </div>

        {/* System Status */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Database className="h-8 w-8 text-blue-500" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Base de Datos
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      PostgreSQL
                    </dd>
                  </dl>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <HardDrive className="h-8 w-8 text-green-500" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Almacenamiento
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      Optimizado
                    </dd>
                  </dl>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Shield className="h-8 w-8 text-purple-500" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Backup Automático
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      Cada 6hrs
                    </dd>
                  </dl>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileArchive className="h-8 w-8 text-orange-500" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Compresión
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      Gzip Activo
                    </dd>
                  </dl>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Admin Actions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Database Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Database className="h-5 w-5 mr-2" />
                Gestión de Base de Datos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">Crear Backup</h4>
                  <p className="text-sm text-gray-500">
                    Crear respaldo completo de la base de datos
                  </p>
                </div>
                <Button 
                  onClick={handleBackup}
                  disabled={isLoading.backup}
                  className="bg-blue-500 hover:bg-blue-600"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isLoading.backup ? "Creando..." : "Backup"}
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">Exportar Datos</h4>
                  <p className="text-sm text-gray-500">
                    Exportar todos los datos en formato JSON
                  </p>
                </div>
                <Button 
                  onClick={handleExport}
                  disabled={isLoading.export}
                  variant="outline"
                >
                  <FileArchive className="h-4 w-4 mr-2" />
                  {isLoading.export ? "Exportando..." : "Exportar"}
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">Validar Integridad</h4>
                  <p className="text-sm text-gray-500">
                    Verificar consistencia de los datos
                  </p>
                </div>
                <Button 
                  onClick={handleIntegrity}
                  disabled={isLoading.integrity}
                  variant="outline"
                  className="border-green-200 text-green-700 hover:bg-green-50"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {isLoading.integrity ? "Validando..." : "Validar"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* System Maintenance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trash2 className="h-5 w-5 mr-2" />
                Mantenimiento del Sistema
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">Limpiar Datos Antiguos</h4>
                  <p className="text-sm text-gray-500">
                    Eliminar logs y recordatorios antiguos
                  </p>
                </div>
                <Button 
                  onClick={handleCleanup}
                  disabled={isLoading.cleanup}
                  variant="outline"
                  className="border-orange-200 text-orange-700 hover:bg-orange-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {isLoading.cleanup ? "Limpiando..." : "Limpiar"}
                </Button>
              </div>

              <div className="p-4 border rounded-lg bg-yellow-50 border-yellow-200">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <Activity className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div className="ml-3">
                    <h4 className="font-medium text-yellow-800">Optimizaciones Activas</h4>
                    <ul className="mt-2 text-sm text-yellow-700 space-y-1">
                      <li>• Compresión Gzip habilitada</li>
                      <li>• Índices de base de datos optimizados</li>
                      <li>• Cache de archivos con ETags</li>
                      <li>• Backup automático cada 6 horas</li>
                      <li>• Optimización de imágenes con Sharp</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Separator className="my-8" />

        {/* Storage Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <HardDrive className="h-5 w-5 mr-2" />
              Sistema de Almacenamiento Optimizado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <FileArchive className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <h4 className="font-medium text-blue-900">Imágenes</h4>
                <p className="text-sm text-blue-700">
                  Optimización automática con Sharp
                  <br />
                  Thumbnails y compresión
                </p>
              </div>
              
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <Database className="h-8 w-8 text-green-500 mx-auto mb-2" />
                <h4 className="font-medium text-green-900">Base de Datos</h4>
                <p className="text-sm text-green-700">
                  PostgreSQL con índices optimizados
                  <br />
                  Backup automático
                </p>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <Shield className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                <h4 className="font-medium text-purple-900">Cache</h4>
                <p className="text-sm text-purple-700">
                  ETags y headers optimizados
                  <br />
                  Compresión Gzip
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
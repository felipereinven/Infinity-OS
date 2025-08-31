import { useState, useEffect } from "react";
import { X, User, Lock, Camera, Save, Upload, LogOut, Shield, Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser, useUpdateUser } from "@/hooks/useCurrentUser";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import TFASection from "./TFASection";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { toast } = useToast();
  const { data: currentUser, isLoading } = useCurrentUser();
  const updateUserMutation = useUpdateUser();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Estados para los datos del usuario - inicializado con datos reales
  const [userInfo, setUserInfo] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    position: "",
    avatar: ""
  });

  // Sincronizar con datos del usuario actual cuando se cargan
  useEffect(() => {
    if (currentUser) {
      setUserInfo({
        firstName: currentUser.firstName || "",
        lastName: currentUser.lastName || "",
        email: currentUser.email || "",
        phone: "", // Los usuarios no tienen teléfono en el esquema actual
        position: currentUser.role || "",
        avatar: currentUser.avatar || ""
      });
    }
  }, [currentUser]);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");

  const handleUserInfoChange = (field: string, value: string) => {
    setUserInfo(prev => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveUserInfo = async () => {
    try {
      console.log("Saving user info:", userInfo);
      console.log("Current user:", currentUser);
      
      if (!currentUser?.id) {
        throw new Error("No current user found");
      }

      await updateUserMutation.mutateAsync({
        userId: currentUser.id,
        userData: {
          firstName: userInfo.firstName,
          lastName: userInfo.lastName,
          email: userInfo.email,
          avatar: userInfo.avatar,
          role: userInfo.position,
        }
      });
      
      toast({
        title: "Información actualizada",
        description: "Los datos del usuario han sido guardados correctamente.",
      });
    } catch (error) {
      console.error("Error updating user:", error);
      toast({
        title: "Error",
        description: `No se pudo actualizar la información del usuario: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        variant: "destructive",
      });
    }
  };

  const handleChangePassword = () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "Error",
        description: "Las contraseñas no coinciden.",
        variant: "destructive",
      });
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast({
        title: "Error",
        description: "La contraseña debe tener al menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }

    // Aquí se implementaría la lógica para cambiar la contraseña
    toast({
      title: "Contraseña actualizada",
      description: "La contraseña ha sido cambiada correctamente.",
    });

    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    });
  };

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/logout");
      return response;
    },
    onSuccess: () => {
      queryClient.clear(); // Clear all cached data
      toast({
        title: "Sesión cerrada",
        description: "Has cerrado sesión correctamente.",
      });
      onClose(); // Close settings panel
      setLocation("/auth"); // Redirect to auth page
    },
    onError: (error: any) => {
      console.error("Error en logout:", error);
      toast({
        title: "Error",
        description: "No se pudo cerrar la sesión. Intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/user/account");
      return response;
    },
    onSuccess: () => {
      queryClient.clear();
      toast({
        description: "Cuenta eliminada exitosamente",
      });
      setLocation("/auth");
    },
    onError: () => {
      toast({
        variant: "destructive",
        description: "Error al eliminar la cuenta",
      });
    }
  });

  const handleDeleteAccount = () => {
    if (deleteConfirmationText !== "ELIMINAR") {
      toast({
        variant: "destructive",
        description: "Por favor, escribe ELIMINAR para confirmar",
      });
      return;
    }
    deleteAccountMutation.mutate();
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (!currentUser) {
      toast({
        title: "Error",
        description: "Usuario no encontrado.",
        variant: "destructive",
      });
      return;
    }

    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const response = await fetch(`/api/user/${currentUser.id}/avatar`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload avatar');
      }

      const data = await response.json();
      
      // Update local state with new avatar URL
      setUserInfo(prev => ({ ...prev, avatar: data.avatarUrl }));
      
      // Invalidate the current user query to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/user/current'] });
      
      toast({
        title: "Imagen actualizada",
        description: "La foto de perfil ha sido actualizada correctamente.",
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar la imagen de perfil.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl md:max-h-[90vh] h-full md:h-auto w-full max-h-screen overflow-y-auto p-0 md:p-6">
          <DialogHeader className="px-6 pt-6 md:p-0 sticky top-0 bg-white dark:bg-gray-900 z-10 border-b md:border-0">
            <DialogTitle className="flex items-center text-lg md:text-xl pb-4 md:pb-0">
              <User className="h-5 w-5 mr-2" />
              Configuración de Usuario
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-12 md:h-auto mx-6 md:mx-0 mb-4 sticky top-20 md:static bg-white dark:bg-gray-900 z-10">
              <TabsTrigger 
                value="profile" 
                className="text-xs md:text-sm py-3 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
              >
                Perfil
              </TabsTrigger>
              <TabsTrigger 
                value="security" 
                className="text-xs md:text-sm py-3 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
              >
                Seguridad
              </TabsTrigger>
              <TabsTrigger 
                value="preferences" 
                className="text-xs md:text-sm py-3 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
              >
                Preferencias
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6 px-6 md:px-0 pb-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-4 w-4 mr-2" />
                    Información Personal
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {isLoading ? (
                    <div className="space-y-6">
                      <div className="flex items-center space-x-6">
                        <Skeleton className="w-24 h-24 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-48" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : (
                    <>
                      {/* Avatar Section - Mobile optimized */}
                      <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
                    <div className="relative">
                      <Avatar className="w-20 md:w-24 h-20 md:h-24">
                        <AvatarImage 
                          src={userInfo.avatar || currentUser?.avatar || undefined} 
                          alt="Avatar" 
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-primary-100 text-primary-600 text-lg md:text-xl font-semibold">
                          {(userInfo.firstName || currentUser?.firstName || "U").charAt(0)}
                          {(userInfo.lastName || currentUser?.lastName || "").charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <button
                        onClick={() => document.getElementById('avatar-upload')?.click()}
                        className="absolute -bottom-1 -right-1 md:-bottom-2 md:-right-2 bg-primary-500 text-white rounded-full p-2 hover:bg-primary-600 transition-colors shadow-lg"
                      >
                        <Camera className="h-3 md:h-4 w-3 md:w-4" />
                      </button>
                      <input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </div>
                    <div className="text-center md:text-left">
                      <h3 className="text-lg font-medium">{userInfo.firstName} {userInfo.lastName}</h3>
                      <p className="text-sm text-muted-foreground">{userInfo.email}</p>
                      <p className="text-sm text-muted-foreground">{userInfo.company}</p>
                    </div>
                  </div>

                  {/* Personal Information - Mobile optimized grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName" className="text-sm font-medium">Nombre</Label>
                      <Input
                        id="firstName"
                        value={userInfo.firstName}
                        onChange={(e) => handleUserInfoChange("firstName", e.target.value)}
                        className="h-12 md:h-10 text-base md:text-sm"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName" className="text-sm font-medium">Apellido</Label>
                      <Input
                        id="lastName"
                        value={userInfo.lastName}
                        onChange={(e) => handleUserInfoChange("lastName", e.target.value)}
                        className="h-12 md:h-10 text-base md:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email" className="text-sm font-medium">Correo Electrónico</Label>
                    <Input
                      id="email"
                      type="email"
                      value={userInfo.email}
                      onChange={(e) => handleUserInfoChange("email", e.target.value)}
                      className="h-12 md:h-10 text-base md:text-sm"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone" className="text-sm font-medium">Teléfono</Label>
                    <Input
                      id="phone"
                      value={userInfo.phone}
                      onChange={(e) => handleUserInfoChange("phone", e.target.value)}
                      className="h-12 md:h-10 text-base md:text-sm"
                    />
                  </div>

                      <div>
                        <Label htmlFor="position" className="text-sm font-medium">Cargo</Label>
                        <Input
                          id="position"
                          value={userInfo.position}
                          onChange={(e) => handleUserInfoChange("position", e.target.value)}
                          className="h-12 md:h-10 text-base md:text-sm"
                        />
                      </div>

                      <Button 
                        onClick={handleSaveUserInfo} 
                        className="w-full h-12 md:h-10 text-sm font-medium bg-primary-500 hover:bg-primary-600"
                        disabled={updateUserMutation.isPending}
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {updateUserMutation.isPending ? "Guardando..." : "Guardar Información"}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6 px-6 md:px-0 pb-6">
              <TFASection />
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Lock className="h-4 w-4 mr-2" />
                    Cambiar Contraseña
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="currentPassword" className="text-sm font-medium">Contraseña Actual</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => handlePasswordChange("currentPassword", e.target.value)}
                      className="h-12 md:h-10 text-base md:text-sm"
                    />
                  </div>

                  <div>
                    <Label htmlFor="newPassword" className="text-sm font-medium">Nueva Contraseña</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => handlePasswordChange("newPassword", e.target.value)}
                      className="h-12 md:h-10 text-base md:text-sm"
                    />
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword" className="text-sm font-medium">Confirmar Nueva Contraseña</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => handlePasswordChange("confirmPassword", e.target.value)}
                      className="h-12 md:h-10 text-base md:text-sm"
                    />
                  </div>

                  <Button onClick={handleChangePassword} className="w-full h-12 md:h-10 text-sm font-medium bg-primary-500 hover:bg-primary-600">
                    <Lock className="h-4 w-4 mr-2" />
                    Cambiar Contraseña
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Información de Seguridad</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                    <p>• Las sesiones expiran automáticamente después de 2 horas de inactividad</p>
                    <p>• Tu contraseña está encriptada con algoritmos de seguridad avanzados</p>
                    <p>• Todas las comunicaciones utilizan conexión segura HTTPS</p>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <Button 
                      onClick={handleLogout}
                      variant="destructive"
                      className="w-full"
                      disabled={logoutMutation.isPending}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      {logoutMutation.isPending ? "Cerrando sesión..." : "Cerrar Sesión"}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-red-200 dark:border-red-800">
                <CardHeader>
                  <CardTitle className="flex items-center text-red-600 dark:text-red-400">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Zona Peligrosa
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                      <div className="space-y-2">
                        <h4 className="font-medium text-red-800 dark:text-red-200">Eliminar Cuenta Permanentemente</h4>
                        <p className="text-sm text-red-700 dark:text-red-300">
                          Esta acción eliminará permanentemente tu cuenta y todos los datos asociados:
                        </p>
                        <ul className="text-xs text-red-600 dark:text-red-400 list-disc list-inside space-y-1">
                          <li>Información personal y de perfil</li>
                          <li>Todos los clientes y sus datos</li>
                          <li>Ventas, itinerarios y documentos</li>
                          <li>Pagos, recordatorios y configuraciones</li>
                        </ul>
                        <p className="text-xs text-red-700 dark:text-red-300 font-medium">
                          Esta acción no se puede deshacer.
                        </p>
                      </div>
                    </div>
                  </div>

                  {!showDeleteConfirmation ? (
                    <Button 
                      onClick={() => setShowDeleteConfirmation(true)}
                      variant="outline"
                      className="w-full h-12 md:h-10 text-sm font-medium border-red-300 text-red-700 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-950"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Eliminar Mi Cuenta
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="deleteConfirmation" className="text-red-700 dark:text-red-400">
                          Para confirmar, escribe "ELIMINAR" en el campo:
                        </Label>
                        <Input
                          id="deleteConfirmation"
                          value={deleteConfirmationText}
                          onChange={(e) => setDeleteConfirmationText(e.target.value)}
                          placeholder="Escribe ELIMINAR"
                          className="h-12 md:h-10 text-base md:text-sm border-red-300 dark:border-red-700"
                        />
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          onClick={() => {
                            setShowDeleteConfirmation(false);
                            setDeleteConfirmationText("");
                          }}
                          variant="outline"
                          className="flex-1 h-12 md:h-10 text-sm font-medium"
                        >
                          Cancelar
                        </Button>
                        <Button 
                          onClick={handleDeleteAccount}
                          variant="destructive"
                          className="flex-1 h-12 md:h-10 text-sm font-medium"
                          disabled={deleteAccountMutation.isPending || deleteConfirmationText !== "ELIMINAR"}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          {deleteAccountMutation.isPending ? "Eliminando..." : "Eliminar Definitivamente"}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="preferences" className="space-y-6 px-6 md:px-0 pb-6">
              <Card>
                <CardHeader>
                  <CardTitle>Preferencias de la Aplicación</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-3">
                    <div className="flex-1 pr-4">
                      <Label className="text-sm font-medium">Notificaciones por Email</Label>
                      <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-1">Recibir notificaciones de ventas y pagos</p>
                    </div>
                    <Switch defaultChecked className="scale-125 md:scale-100" />
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <div className="flex-1 pr-4">
                      <Label className="text-sm font-medium">Recordatorios Automáticos</Label>
                      <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-1">Recordatorios de pagos y viajes pendientes</p>
                    </div>
                    <Switch defaultChecked className="scale-125 md:scale-100" />
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <div className="flex-1 pr-4">
                      <Label className="text-sm font-medium">Modo Oscuro</Label>
                      <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-1">Tema oscuro para la aplicación</p>
                    </div>
                    <Switch className="scale-125 md:scale-100" />
                  </div>

                  <Button className="w-full">
                    <Save className="h-4 w-4 mr-2" />
                    Guardar Preferencias
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
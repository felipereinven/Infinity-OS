import { useState, useEffect } from "react";
import { X, User, Lock, Camera, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser, useUpdateCurrentUser } from "@/hooks/useCurrentUser";
import { Skeleton } from "@/components/ui/skeleton";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { toast } = useToast();
  const { data: currentUser, isLoading } = useCurrentUser();
  const updateUserMutation = useUpdateCurrentUser();
  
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

  const [showAvatarCrop, setShowAvatarCrop] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);

  const handleUserInfoChange = (field: string, value: string) => {
    setUserInfo(prev => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveUserInfo = async () => {
    try {
      await updateUserMutation.mutateAsync({
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        email: userInfo.email,
        avatar: userInfo.avatar,
        role: userInfo.position,
      });
      
      toast({
        title: "Información actualizada",
        description: "Los datos del usuario han sido guardados correctamente.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la información del usuario.",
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

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setShowAvatarCrop(true);
    }
  };

  const handleAvatarSave = () => {
    if (selectedImage) {
      // Aquí se implementaría la lógica para subir y procesar la imagen
      const imageUrl = URL.createObjectURL(selectedImage);
      setUserInfo(prev => ({ ...prev, avatar: imageUrl }));
      
      toast({
        title: "Avatar actualizado",
        description: "Tu foto de perfil ha sido actualizada correctamente.",
      });
      
      setShowAvatarCrop(false);
      setSelectedImage(null);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <User className="h-5 w-5 mr-2" />
              Configuración de Usuario
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="profile">Perfil</TabsTrigger>
              <TabsTrigger value="security">Seguridad</TabsTrigger>
              <TabsTrigger value="preferences">Preferencias</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6">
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
                      {/* Avatar Section */}
                      <div className="flex items-center space-x-6">
                    <div className="relative">
                      <Avatar className="w-24 h-24">
                        <AvatarImage src={userInfo.avatar} alt="Avatar" />
                        <AvatarFallback>
                          {userInfo.firstName.charAt(0)}{userInfo.lastName.charAt(0) || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <button
                        onClick={() => document.getElementById('avatar-upload')?.click()}
                        className="absolute -bottom-2 -right-2 bg-primary-500 text-white rounded-full p-2 hover:bg-primary-600 transition-colors"
                      >
                        <Camera className="h-4 w-4" />
                      </button>
                      <input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">Foto de Perfil</h3>
                      <p className="text-sm text-gray-500">
                        Haz clic en el ícono de cámara para cambiar tu foto
                      </p>
                    </div>
                  </div>

                  {/* Personal Information */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">Nombre</Label>
                      <Input
                        id="firstName"
                        value={userInfo.firstName}
                        onChange={(e) => handleUserInfoChange("firstName", e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Apellido</Label>
                      <Input
                        id="lastName"
                        value={userInfo.lastName}
                        onChange={(e) => handleUserInfoChange("lastName", e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email">Correo Electrónico</Label>
                    <Input
                      id="email"
                      type="email"
                      value={userInfo.email}
                      onChange={(e) => handleUserInfoChange("email", e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Teléfono</Label>
                    <Input
                      id="phone"
                      value={userInfo.phone}
                      onChange={(e) => handleUserInfoChange("phone", e.target.value)}
                    />
                  </div>

                      <div>
                        <Label htmlFor="position">Cargo</Label>
                        <Input
                          id="position"
                          value={userInfo.position}
                          onChange={(e) => handleUserInfoChange("position", e.target.value)}
                        />
                      </div>

                      <Button 
                        onClick={handleSaveUserInfo} 
                        className="w-full"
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

            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Lock className="h-4 w-4 mr-2" />
                    Cambiar Contraseña
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="currentPassword">Contraseña Actual</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => handlePasswordChange("currentPassword", e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="newPassword">Nueva Contraseña</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => handlePasswordChange("newPassword", e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword">Confirmar Nueva Contraseña</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => handlePasswordChange("confirmPassword", e.target.value)}
                    />
                  </div>

                  <Button onClick={handleChangePassword} className="w-full">
                    <Lock className="h-4 w-4 mr-2" />
                    Cambiar Contraseña
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Información de Seguridad</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm text-gray-600">
                    <p>• Último acceso: Hoy a las 10:30 AM</p>
                    <p>• Dispositivo: Chrome en Windows</p>
                    <p>• IP: 192.168.1.100</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="preferences" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Preferencias de la Aplicación</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Notificaciones por Email</Label>
                      <p className="text-sm text-gray-500">Recibir notificaciones de ventas y pagos</p>
                    </div>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Recordatorios Automáticos</Label>
                      <p className="text-sm text-gray-500">Recordatorios de pagos y viajes pendientes</p>
                    </div>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Modo Oscuro</Label>
                      <p className="text-sm text-gray-500">Tema oscuro para la aplicación</p>
                    </div>
                    <input type="checkbox" className="rounded" />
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

      {/* Avatar Crop Modal */}
      <Dialog open={showAvatarCrop} onOpenChange={setShowAvatarCrop}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajustar Foto de Perfil</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedImage && (
              <div className="flex justify-center">
                <img 
                  src={URL.createObjectURL(selectedImage)} 
                  alt="Preview" 
                  className="w-48 h-48 object-cover rounded-full border-4 border-gray-200"
                />
              </div>
            )}
            <div className="flex space-x-2">
              <Button onClick={handleAvatarSave} className="flex-1">
                <Save className="h-4 w-4 mr-2" />
                Guardar
              </Button>
              <Button variant="outline" onClick={() => setShowAvatarCrop(false)} className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
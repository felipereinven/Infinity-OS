import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Settings, 
  Users, 
  GraduationCap, 
  BookOpen, 
  Play, 
  FileText, 
  Award,
  BarChart3,
  CreditCard,
  Shield,
  Database,
  Activity
} from "lucide-react";

// Component imports
import AdminUsers from "@/components/Admin/AdminUsers";
import AdminAcademy from "@/components/Admin/AdminAcademy";
import AdminStats from "@/components/Admin/AdminStats";
import AdminSystem from "@/components/Admin/AdminSystem";

interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  organizationName?: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

interface SystemStats {
  totalUsers: number;
  activeUsers: number;
  totalCourses: number;
  totalLessons: number;
  totalEnrollments: number;
  monthlyRevenue: number;
  totalRevenue: number;
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState("overview");

  // Check if user is super admin
  const { data: currentUser } = useQuery<User>({
    queryKey: ["/api/user/current"],
  });

  // Get system stats
  const { data: stats, isLoading: statsLoading } = useQuery<SystemStats>({
    queryKey: ["/api/admin/stats"],
  });

  // Get all users
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  // Security check
  if (currentUser && currentUser.role !== 'super_admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Shield className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-red-600">Acceso Denegado</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground">
              No tienes permisos para acceder al panel de administración.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Panel de Administración</h1>
          <p className="text-muted-foreground">
            Gestiona toda la configuración del sistema Infinity TravelOS
          </p>
        </div>
        <Badge variant="destructive" className="text-sm">
          <Shield className="h-4 w-4 mr-1" />
          Super Admin
        </Badge>
      </div>

      {/* Quick Stats Overview */}
      {!statsLoading && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="flex items-center p-6">
              <Users className="h-8 w-8 text-blue-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Usuarios Activos</p>
                <p className="text-2xl font-bold">{stats.activeUsers}/{stats.totalUsers}</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="flex items-center p-6">
              <GraduationCap className="h-8 w-8 text-green-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Cursos</p>
                <p className="text-2xl font-bold">{stats.totalCourses}</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="flex items-center p-6">
              <BookOpen className="h-8 w-8 text-purple-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Lecciones</p>
                <p className="text-2xl font-bold">{stats.totalLessons}</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="flex items-center p-6">
              <CreditCard className="h-8 w-8 text-orange-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Ingresos Mes</p>
                <p className="text-2xl font-bold">${stats.monthlyRevenue || 0}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center space-x-2">
            <Activity className="h-4 w-4" />
            <span>Resumen</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center space-x-2">
            <Users className="h-4 w-4" />
            <span>Usuarios</span>
          </TabsTrigger>
          <TabsTrigger value="academy" className="flex items-center space-x-2">
            <GraduationCap className="h-4 w-4" />
            <span>Academia</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Sistema</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <AdminStats stats={stats} statsLoading={statsLoading} users={users} />
        </TabsContent>

        <TabsContent value="users">
          <AdminUsers users={users} usersLoading={usersLoading} />
        </TabsContent>

        <TabsContent value="academy">
          <AdminAcademy />
        </TabsContent>

        <TabsContent value="system">
          <AdminSystem />
        </TabsContent>
      </Tabs>
    </div>
  );
}
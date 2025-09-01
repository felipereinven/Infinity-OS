import { Users, DollarSign, Clock, Plane, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatsCard from "@/components/Dashboard/StatsCard";
import RecentSales from "@/components/Dashboard/RecentSales";
import UpcomingReminders from "@/components/Dashboard/UpcomingReminders";
import SalesChart from "@/components/Dashboard/SalesChart";
import TopProducts from "@/components/Dashboard/TopProducts";
import { MobileGrid } from "@/components/Mobile/MobileOptimized";
import { PageContainer } from "@/components/Layout/PageContainer";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/formatters";
import { useIsMobile } from "@/hooks/useIsMobile";

interface DashboardStats {
  activeClients: number;
  monthlySales: string;
  pendingPayments: string;
  weeklyTrips: number;
}

interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  organizationName?: string;
  role: string;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });
  
  const { data: currentUser } = useQuery<User>({
    queryKey: ["/api/user/current"],
  });
  
  const isMobile = useIsMobile();
  const [, setLocation] = useLocation();

  const handleNewSale = () => {
    setLocation('/sales');
  };

  const handleExport = () => {
    // Create CSV export of dashboard data
    const csvData = [
      ['Métrica', 'Valor'],
      ['Clientes Activos', stats?.activeClients || 0],
      ['Ventas del Mes', stats?.monthlySales || '0'],
      ['Pagos Pendientes', stats?.pendingPayments || '0'],
      ['Viajes Semanales', stats?.weeklyTrips || 0]
    ];
    
    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <PageContainer>
      {/* Page header */}
      <div className={isMobile ? "mb-6" : "md:flex md:items-center md:justify-between mb-8"}>
        <div className="flex-1 min-w-0">
          <h2 className={`font-bold leading-7 text-gray-900 dark:text-gray-100 ${isMobile ? "text-xl" : "text-2xl sm:text-3xl"} sm:truncate`}>
            {currentUser?.organizationName ? `Dashboard de ${currentUser.organizationName}` : "Dashboard"}
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {currentUser?.organizationName ? `Bienvenido a ${currentUser.organizationName} - Resumen de actividades y métricas` : "Resumen de actividades y métricas de la agencia"}
          </p>
        </div>
        {!isMobile && (
          <div className="mt-4 flex md:mt-0 md:ml-4 space-x-3">
            <Button 
              variant="outline" 
              className="flex items-center"
              onClick={handleExport}
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
            <Button 
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
              onClick={handleNewSale}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nueva Venta
            </Button>
          </div>
        )}
      </div>

      {/* Saludo personalizado */}
      {currentUser?.organizationName && (
        <div className="bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20 rounded-lg p-4 mb-6 border border-primary-200 dark:border-primary-800">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Users className="h-8 w-8 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                ¡Hola {currentUser.firstName}! 👋
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Gestiona las operaciones de <span className="font-medium text-primary-700 dark:text-primary-300">{currentUser.organizationName}</span> desde tu panel de control.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <MobileGrid className={`${isMobile ? "grid-cols-2 gap-3 mb-6" : "grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8"}`}>
        {isLoading ? (
          <>
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </>
        ) : (
          <>
            <StatsCard
              title="Clientes Activos"
              value={stats?.activeClients || 0}
              change="+12%"
              changeType="positive"
              icon={Users}
              iconColor="text-white"
              iconBgColor="bg-primary-500"
            />
            <StatsCard
              title="Ventas del Mes"
              value={formatCurrency(stats?.monthlySales || "0")}
              change="+8%"
              changeType="positive"
              icon={DollarSign}
              iconColor="text-white"
              iconBgColor="bg-success-500"
            />
            <StatsCard
              title="Cobros Pendientes"
              value={formatCurrency(stats?.pendingPayments || "0")}
              change="15 facturas"
              changeType="neutral"
              icon={Clock}
              iconColor="text-white"
              iconBgColor="bg-warning-500"
            />
            <StatsCard
              title="Viajes Esta Semana"
              value={stats?.weeklyTrips || 0}
              change="3 salidas mañana"
              changeType="neutral"
              icon={Plane}
              iconColor="text-white"
              iconBgColor="bg-primary-500"
            />
          </>
        )}
      </MobileGrid>

      {/* Charts and Content */}
      <div className={`grid gap-8 mb-8 ${isMobile ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"}`}>
        <SalesChart />
        <TopProducts />
      </div>

      {/* Recent Activity */}
      <div className={`grid gap-8 ${isMobile ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"}`}>
        <RecentSales />
        <UpcomingReminders />
      </div>
    </PageContainer>
  );
}
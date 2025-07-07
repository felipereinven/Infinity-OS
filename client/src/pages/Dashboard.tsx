import { Users, DollarSign, Clock, Plane, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatsCard from "@/components/Dashboard/StatsCard";
import RecentSales from "@/components/Dashboard/RecentSales";
import UpcomingReminders from "@/components/Dashboard/UpcomingReminders";
import SalesChart from "@/components/Dashboard/SalesChart";
import TopProducts from "@/components/Dashboard/TopProducts";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/formatters";

interface DashboardStats {
  activeClients: number;
  monthlySales: string;
  pendingPayments: string;
  weeklyTrips: number;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Dashboard
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Resumen de actividades y métricas de la agencia
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4 space-x-3">
            <Button variant="outline" className="flex items-center">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
            <Button className="bg-primary-500 hover:bg-primary-600 flex items-center">
              <Plus className="h-4 w-4 mr-2" />
              Nueva Venta
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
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
                changeType="warning"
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
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-8">
          <div className="lg:col-span-2">
            <RecentSales />
          </div>
          <div className="lg:col-span-1">
            <UpcomingReminders />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <SalesChart />
          <TopProducts />
        </div>
      </div>
    </div>
  );
}

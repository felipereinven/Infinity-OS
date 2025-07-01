import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, TrophyIcon, TrendingUpIcon, UsersIcon, CalendarIcon } from "lucide-react";
import { Link } from "wouter";

interface AdvisorSale {
  id: number;
  clientId: number;
  productId: number | null;
  productName: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
  saleDate: Date | null;
  travelDate: Date | null;
  client: {
    id: number;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
  };
  product?: {
    id: number;
    name: string;
    type: string;
    price: string;
  };
}

interface AdvisorStats {
  totalSales: number;
  totalRevenue: string;
  totalClients: number;
  averageSaleAmount: string;
  completedSales: number;
  pendingSales: number;
}

export default function AdvisorDetails() {
  const params = useParams();
  const advisorId = params.id;

  const { data: advisor, isLoading: advisorLoading } = useQuery({
    queryKey: ["/api/users", advisorId],
    queryFn: () => fetch(`/api/users/${advisorId}`).then(res => res.json()),
    enabled: !!advisorId
  });

  const { data: sales = [], isLoading: salesLoading } = useQuery<AdvisorSale[]>({
    queryKey: ["/api/sales/advisor", advisorId],
    queryFn: () => fetch(`/api/sales/advisor/${advisorId}`).then(res => res.json()),
    enabled: !!advisorId
  });

  const { data: stats, isLoading: statsLoading } = useQuery<AdvisorStats>({
    queryKey: ["/api/sales/advisor", advisorId, "stats"],
    queryFn: () => fetch(`/api/sales/advisor/${advisorId}/stats`).then(res => res.json()),
    enabled: !!advisorId
  });

  const formatCurrency = (amount: string) => {
    const num = Number(amount);
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return 'No especificada';
    const d = new Date(date);
    return d.toLocaleDateString('es-CO');
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
      case 'pagado':
        return <Badge className="bg-green-100 text-green-800">Pagado</Badge>;
      case 'pending':
      case 'pendiente':
        return <Badge className="bg-yellow-100 text-yellow-800">Pendiente</Badge>;
      case 'cancelled':
      case 'cancelado':
        return <Badge className="bg-red-100 text-red-800">Cancelado</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">{status}</Badge>;
    }
  };

  if (advisorLoading || salesLoading || statsLoading) {
    return (
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="text-center py-8">
            <p className="text-muted-foreground">Cargando información del asesor...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!advisor) {
    return (
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="text-center py-8">
            <p className="text-muted-foreground">Asesor no encontrado</p>
            <Link href="/sales-advisors">
              <Button variant="outline" className="mt-4">
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                Volver al ranking
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Header con botón de regreso */}
        <div className="mb-8">
          <Link href="/sales-advisors">
            <Button variant="outline" className="mb-4">
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Volver al ranking
            </Button>
          </Link>
          
          <div className="md:flex md:items-center md:justify-between">
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
                {advisor.firstName} {advisor.lastName}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Asesor de Ventas • {advisor.email}
              </p>
            </div>
          </div>
        </div>

        {/* Estadísticas del asesor */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Ventas</CardTitle>
                <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalSales}</div>
                <p className="text-xs text-muted-foreground">
                  Ventas realizadas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                <TrophyIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
                <p className="text-xs text-muted-foreground">
                  Revenue generado
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Clientes Atendidos</CardTitle>
                <UsersIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalClients}</div>
                <p className="text-xs text-muted-foreground">
                  Clientes únicos
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Promedio por Venta</CardTitle>
                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(stats.averageSaleAmount)}</div>
                <p className="text-xs text-muted-foreground">
                  Valor promedio
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Lista de ventas */}
        <Card>
          <CardHeader>
            <CardTitle>Ventas Realizadas</CardTitle>
            <CardDescription>
              Historial completo de ventas del asesor
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sales.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No hay ventas registradas para este asesor</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-lg">
                          {sale.productName}
                        </h3>
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatCurrency(sale.totalAmount)}</p>
                          <p className="text-sm text-muted-foreground">
                            Pagado: {formatCurrency(sale.paidAmount)}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">
                            Cliente: {sale.client.firstName} {sale.client.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {sale.client.email} • {sale.client.phone}
                          </p>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Fecha Venta</p>
                            <p className="text-sm font-medium">{formatDate(sale.saleDate)}</p>
                          </div>
                          
                          {sale.travelDate && (
                            <div className="text-right">
                              <p className="text-sm text-muted-foreground">Fecha Viaje</p>
                              <p className="text-sm font-medium">{formatDate(sale.travelDate)}</p>
                            </div>
                          )}
                          
                          <div>
                            {getStatusBadge(sale.status)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
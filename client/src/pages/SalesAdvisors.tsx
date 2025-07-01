import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrophyIcon, TrendingUpIcon, UsersIcon, UserPlusIcon, TargetIcon } from "lucide-react";

interface SalesRankingData {
  userId: number;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  targetAmount: string;
  achievedAmount: string;
  completionPercentage: string;
  ranking: number;
  salesCount: number;
}

export default function SalesAdvisors() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const { data: ranking = [], isLoading } = useQuery({
    queryKey: ['/api/sales-ranking', selectedPeriod, selectedYear, selectedMonth],
    queryFn: async () => {
      const params = new URLSearchParams({
        period: selectedPeriod,
        year: selectedYear.toString(),
      });
      
      if (selectedPeriod === 'monthly') {
        params.append('month', selectedMonth.toString());
      }
      
      const response = await fetch(`/api/sales-ranking?${params}`);
      if (!response.ok) throw new Error('Failed to fetch ranking');
      return response.json() as Promise<SalesRankingData[]>;
    },
  });

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(Number(amount));
  };

  const getRankingBadgeColor = (rank: number) => {
    if (rank === 1) return "bg-yellow-500 text-white";
    if (rank === 2) return "bg-gray-400 text-white";
    if (rank === 3) return "bg-amber-600 text-white";
    return "bg-gray-200 text-gray-800";
  };

  const getRankingIcon = (rank: number) => {
    if (rank <= 3) return <TrophyIcon className="h-4 w-4" />;
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">Ranking de Asesores de Venta</h1>
          <p className="text-muted-foreground">
            Desempeño y estadísticas de los asesores comerciales
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex items-center gap-2">
            <UserPlusIcon className="h-4 w-4" />
            Agregar Asesor
          </Button>
          <Button className="flex items-center gap-2">
            <TargetIcon className="h-4 w-4" />
            Establecer Metas
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-4 mb-6">
        <Select value={selectedPeriod} onValueChange={(value: 'monthly' | 'yearly') => setSelectedPeriod(value)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Período" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Mensual</SelectItem>
            <SelectItem value="yearly">Anual</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Año" />
          </SelectTrigger>
          <SelectContent>
            {[currentYear - 1, currentYear, currentYear + 1].map(year => (
              <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedPeriod === 'monthly' && (
          <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Mes" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                <SelectItem key={month} value={month.toString()}>
                  {new Date(2024, month - 1).toLocaleDateString('es-ES', { month: 'long' })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Estadísticas generales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Asesores</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{ranking.length}</div>
            <p className="text-xs text-muted-foreground">
              Asesores activos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas Totales</CardTitle>
            <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(ranking.reduce((acc, r) => acc + Number(r.achievedAmount), 0).toString())}
            </div>
            <p className="text-xs text-muted-foreground">
              Período actual
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Promedio Cumplimiento</CardTitle>
            <TrophyIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {ranking.length > 0
                ? `${(ranking.reduce((acc, r) => acc + Number(r.completionPercentage), 0) / ranking.length).toFixed(1)}%`
                : '0%'}
            </div>
            <p className="text-xs text-muted-foreground">
              De metas alcanzadas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Ranking de asesores */}
      <Card>
        <CardHeader>
          <CardTitle>Ranking de Desempeño</CardTitle>
          <CardDescription>
            Clasificación de asesores por porcentaje de cumplimiento de metas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Cargando ranking...</p>
            </div>
          ) : ranking.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No hay datos disponibles para el período seleccionado</p>
            </div>
          ) : (
            <div className="space-y-4">
              {ranking.map((advisor) => (
                <div key={advisor.userId} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <Badge className={`flex items-center gap-1 ${getRankingBadgeColor(advisor.ranking)}`}>
                      {getRankingIcon(advisor.ranking)}
                      #{advisor.ranking}
                    </Badge>
                    
                    <div>
                      <h3 className="font-semibold">
                        {advisor.user.firstName} {advisor.user.lastName}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {advisor.user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <p className="text-sm text-muted-foreground">Ventas</p>
                      <p className="font-medium">{advisor.salesCount}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-muted-foreground">Monto Vendido</p>
                      <p className="font-medium">{formatCurrency(advisor.achievedAmount)}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-muted-foreground">Cumplimiento</p>
                      <p className={`font-bold ${
                        Number(advisor.completionPercentage) >= 100 ? 'text-green-600' :
                        Number(advisor.completionPercentage) >= 80 ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {Number(advisor.completionPercentage).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
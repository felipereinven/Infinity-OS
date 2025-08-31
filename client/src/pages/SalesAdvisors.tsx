import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrophyIcon, TrendingUpIcon, UsersIcon, UserPlusIcon, TargetIcon } from "lucide-react";
import { Link } from "wouter";
import { AddAdvisorDialog } from "@/components/Advisors/AddAdvisorDialog";
import { SetGoalsDialog } from "@/components/Advisors/SetGoalsDialog";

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
  const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedYear, setSelectedYear] = useState('2024');
  const [selectedMonth, setSelectedMonth] = useState('12');
  const [showAddAdvisor, setShowAddAdvisor] = useState(false);
  const [showSetGoals, setShowSetGoals] = useState(false);

  const { data: ranking = [], isLoading } = useQuery<SalesRankingData[]>({
    queryKey: ["/api/sales-ranking", selectedPeriod, selectedYear, selectedMonth],
    queryFn: () => {
      const params = new URLSearchParams({
        period: selectedPeriod,
        year: selectedYear,
      });
      
      if (selectedPeriod === 'monthly') {
        params.append('month', selectedMonth);
      }
      
      return fetch(`/api/sales-ranking?${params}`).then(res => res.json());
    }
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

  const getCompletionBadge = (percentage: string) => {
    const perc = Number(percentage);
    if (perc >= 100) return <Badge className="bg-green-100 text-green-800">Superado</Badge>;
    if (perc >= 80) return <Badge className="bg-yellow-100 text-yellow-800">En progreso</Badge>;
    return <Badge className="bg-red-100 text-red-800">Por debajo</Badge>;
  };

  const getTrophyIcon = (rank: number) => {
    if (rank <= 3) return <TrophyIcon className="h-4 w-4" />;
    return null;
  };

  return (
    <div className="py-4 md:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header - Mobile optimized */}
        <div className="mb-6">
          <div className="mb-4">
            <h2 className="text-xl md:text-2xl font-bold leading-7 text-gray-900 dark:text-white">
              Ranking de Asesores
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Desempeño y estadísticas comerciales
            </p>
          </div>
          
          {/* Mobile buttons - Stack vertically */}
          <div className="flex flex-col md:flex-row gap-3 md:gap-3">
            <Button 
              variant="outline" 
              className="flex items-center justify-center w-full md:w-auto h-12 md:h-auto text-sm"
              onClick={() => setShowAddAdvisor(true)}
            >
              <UserPlusIcon className="h-4 w-4 mr-2" />
              Agregar Asesor
            </Button>
            <Button 
              className="flex items-center justify-center w-full md:w-auto h-12 md:h-auto text-sm"
              onClick={() => setShowSetGoals(true)}
            >
              <TargetIcon className="h-4 w-4 mr-2" />
              Establecer Metas
            </Button>
          </div>
        </div>

        {/* Filtros - Mobile optimized */}
        <div className="grid grid-cols-2 md:flex gap-3 mb-6">
          <Select value={selectedPeriod} onValueChange={(value: 'monthly' | 'yearly') => setSelectedPeriod(value)}>
            <SelectTrigger className="h-12 md:h-auto md:w-40">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Mensual</SelectItem>
              <SelectItem value="yearly">Anual</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="h-12 md:h-auto md:w-32">
              <SelectValue placeholder="Año" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
            </SelectContent>
          </Select>

          {selectedPeriod === 'monthly' && (
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="h-12 md:h-auto col-span-2 md:col-span-1 md:w-40">
                <SelectValue placeholder="Mes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Enero</SelectItem>
                <SelectItem value="2">Febrero</SelectItem>
                <SelectItem value="3">Marzo</SelectItem>
                <SelectItem value="4">Abril</SelectItem>
                <SelectItem value="5">Mayo</SelectItem>
                <SelectItem value="6">Junio</SelectItem>
                <SelectItem value="7">Julio</SelectItem>
                <SelectItem value="8">Agosto</SelectItem>
                <SelectItem value="9">Septiembre</SelectItem>
                <SelectItem value="10">Octubre</SelectItem>
                <SelectItem value="11">Noviembre</SelectItem>
                <SelectItem value="12">Diciembre</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Resumen estadístico - Mobile optimized */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
                {ranking.length > 0 ? 
                  `${(ranking.reduce((acc, r) => acc + Number(r.completionPercentage), 0) / ranking.length).toFixed(1)}%` : 
                  '0%'
                }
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
              <div className="space-y-3">
                {ranking.map((advisor) => (
                  <Link key={advisor.userId} href={`/advisor/${advisor.userId}`}>
                    <div className="p-4 border rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-all duration-200 active:scale-[0.98]">
                      {/* Mobile layout - Stack information */}
                      <div className="block md:hidden">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-lg text-primary-600 dark:text-primary-400">#{advisor.ranking}</span>
                              {getTrophyIcon(advisor.ranking)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900 dark:text-white">
                                {advisor.user.firstName} {advisor.user.lastName}
                              </h3>
                              <p className="text-xs text-muted-foreground">{advisor.user.email}</p>
                            </div>
                          </div>
                          {getCompletionBadge(advisor.completionPercentage)}
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Ventas</p>
                            <p className="font-bold text-sm">{formatCurrency(advisor.achievedAmount)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Cantidad</p>
                            <p className="font-bold text-sm">{advisor.salesCount}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Cumplimiento</p>
                            <p className={`font-bold text-sm ${
                              Number(advisor.completionPercentage) >= 100 ? 'text-green-600 dark:text-green-400' :
                              Number(advisor.completionPercentage) >= 80 ? 'text-yellow-600 dark:text-yellow-400' :
                              'text-red-600 dark:text-red-400'
                            }`}>
                              {Number(advisor.completionPercentage).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Desktop layout - Horizontal */}
                      <div className="hidden md:flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-lg">#{advisor.ranking}</span>
                            {getTrophyIcon(advisor.ranking)}
                          </div>
                          <div>
                            <h3 className="font-semibold">
                              {advisor.user.firstName} {advisor.user.lastName}
                            </h3>
                            <p className="text-sm text-muted-foreground">{advisor.user.email}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Ventas</p>
                            <p className="font-bold">{formatCurrency(advisor.achievedAmount)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Cantidad</p>
                            <p className="font-bold">{advisor.salesCount}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Estado</p>
                            {getCompletionBadge(advisor.completionPercentage)}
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
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Diálogos */}
      <AddAdvisorDialog
        open={showAddAdvisor}
        onOpenChange={setShowAddAdvisor}
      />
      
      <SetGoalsDialog
        open={showSetGoals}
        onOpenChange={setShowSetGoals}
      />
    </div>
  );
}
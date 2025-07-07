import { useState } from "react";
import { Download, FileText, Filter, Calendar, TrendingUp, Users, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DatePickerWithRange } from "@/components/ui/date-picker";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { useStats } from "@/hooks/useStats";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { DateRange } from "react-day-picker";

const reportTypes = [
  { id: "sales", name: "Reporte de Ventas", description: "Análisis detallado de ventas por período" },
  { id: "clients", name: "Reporte de Clientes", description: "Estadísticas y análisis de clientes" },
  { id: "payments", name: "Reporte de Pagos", description: "Estado de pagos y cartera" },
  { id: "products", name: "Reporte de Productos", description: "Análisis de productos más vendidos" },
  { id: "financial", name: "Reporte Financiero", description: "Resumen financiero completo" },
];

// Mock data for charts - in a real app this would come from API
const salesTrendData = [
  { month: "Ene", ventas: 45000, meta: 50000 },
  { month: "Feb", ventas: 52000, meta: 55000 },
  { month: "Mar", ventas: 48000, meta: 50000 },
  { month: "Abr", ventas: 61000, meta: 60000 },
  { month: "May", ventas: 55000, meta: 58000 },
  { month: "Jun", ventas: 67000, meta: 65000 },
];

const productPerformanceData = [
  { name: "Tours Europa", ventas: 145, ingresos: 435000 },
  { name: "Vuelos Internacionales", ventas: 89, ingresos: 267000 },
  { name: "Hoteles", ventas: 156, ingresos: 234000 },
  { name: "Paquetes Caribe", ventas: 67, ingresos: 201000 },
  { name: "Tours Nacionales", ventas: 123, ingresos: 184500 },
];

const clientSegmentData = [
  { name: "Clientes Frecuentes", value: 35, color: "#2563eb" },
  { name: "Clientes Nuevos", value: 28, color: "#10b981" },
  { name: "Clientes VIP", value: 15, color: "#f59e0b" },
  { name: "Clientes Ocasionales", value: 22, color: "#6b7280" },
];

const paymentStatusData = [
  { mes: "Ene", pagado: 85, pendiente: 15 },
  { mes: "Feb", pagado: 90, pendiente: 10 },
  { mes: "Mar", pagado: 78, pendiente: 22 },
  { mes: "Abr", pagado: 95, pendiente: 5 },
  { mes: "May", pagado: 88, pendiente: 12 },
  { mes: "Jun", pagado: 92, pendiente: 8 },
];

export default function Reports() {
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [exportFormat, setExportFormat] = useState("pdf");

  const { data: stats } = useStats();

  const handleExport = () => {
    // In a real implementation, this would generate and download the report
    const reportName = reportTypes.find(r => r.id === selectedReportType)?.name || "Reporte";
    const format = exportFormat.toUpperCase();
    
    console.log(`Exportando ${reportName} en formato ${format}`);
    console.log("Rango de fechas:", dateRange);
    
    // Simulate download
    setShowExportDialog(false);
    // toast.success(`Reporte exportado en formato ${format}`);
  };

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Reportes y Análisis
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Análisis detallado del rendimiento de la agencia
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4 space-x-3">
            <Button variant="outline" className="flex items-center">
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </Button>
            <Button 
              onClick={() => setShowExportDialog(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar Reporte
            </Button>
          </div>
        </div>

        {/* Key Metrics Summary */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats?.monthlySales || "0")}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success-600">+12%</span> vs mes anterior
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Clientes Activos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeClients || 0}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success-600">+8%</span> vs mes anterior
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cartera Pendiente</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats?.pendingPayments || "0")}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-warning-500">15 facturas</span> pendientes
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tasa de Conversión</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">68%</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success-600">+5%</span> vs mes anterior
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Report Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Resumen General</TabsTrigger>
            <TabsTrigger value="sales">Análisis de Ventas</TabsTrigger>
            <TabsTrigger value="clients">Análisis de Clientes</TabsTrigger>
            <TabsTrigger value="financial">Análisis Financiero</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Sales Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Tendencia de Ventas vs Meta</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesTrendData}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="month" />
                      <YAxis tickFormatter={(value) => `$${value / 1000}k`} />
                      <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, ""]} />
                      <Legend />
                      <Line type="monotone" dataKey="ventas" stroke="hsl(207, 90%, 54%)" strokeWidth={2} name="Ventas Reales" />
                      <Line type="monotone" dataKey="meta" stroke="hsl(142, 71%, 45%)" strokeWidth={2} strokeDasharray="5 5" name="Meta" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Products */}
              <Card>
                <CardHeader>
                  <CardTitle>Productos Más Vendidos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats?.topProducts?.slice(0, 5).map((product, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">{product.name}</div>
                          <div className="text-sm text-gray-500">{product.sales} ventas</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-gray-900">{formatCurrency(product.revenue)}</div>
                          <div className="w-20 bg-gray-200 rounded-full h-2 mt-1">
                            <div 
                              className="bg-primary-500 h-2 rounded-full"
                              style={{ width: `${Math.min((product.sales / 50) * 100, 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )) || (
                      <p className="text-center text-gray-500 py-4">No hay datos de productos</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Client Segments */}
              <Card>
                <CardHeader>
                  <CardTitle>Segmentación de Clientes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={clientSegmentData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}%`}
                        >
                          {clientSegmentData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="sales" className="space-y-6">
            {/* Product Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Rendimiento por Producto</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productPerformanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                      <YAxis yAxisId="left" orientation="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="ventas" fill="hsl(207, 90%, 54%)" name="Cantidad de Ventas" />
                      <Bar yAxisId="right" dataKey="ingresos" fill="hsl(142, 71%, 45%)" name="Ingresos ($)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Sales Summary Table */}
            <Card>
              <CardHeader>
                <CardTitle>Resumen de Ventas por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Categoría
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Ventas
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Ingresos
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Promedio
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Crecimiento
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {productPerformanceData.map((product, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {product.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {product.ventas}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatCurrency(product.ingresos)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatCurrency(product.ingresos / product.ventas)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <Badge className="bg-success-100 text-success-800">
                              +{Math.floor(Math.random() * 20 + 5)}%
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="clients" className="space-y-6">
            {/* Client Growth Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Crecimiento de Base de Clientes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesTrendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="ventas" stroke="hsl(207, 90%, 54%)" strokeWidth={2} name="Nuevos Clientes" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Client Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Clientes por Origen</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Referidos</span>
                      <span className="text-sm font-medium">45%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Marketing Digital</span>
                      <span className="text-sm font-medium">30%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Redes Sociales</span>
                      <span className="text-sm font-medium">15%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Otros</span>
                      <span className="text-sm font-medium">10%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Valor Promedio por Cliente</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary-600">$2,450</div>
                    <p className="text-sm text-gray-500 mt-2">Valor de vida del cliente</p>
                    <div className="mt-4">
                      <Badge className="bg-success-100 text-success-800">+15% vs año anterior</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Retención de Clientes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-success-600">78%</div>
                    <p className="text-sm text-gray-500 mt-2">Tasa de retención</p>
                    <div className="mt-4">
                      <Badge className="bg-success-100 text-success-800">Excelente</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="financial" className="space-y-6">
            {/* Payment Status Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Estado de Pagos por Mes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={paymentStatusData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="mes" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="pagado" stackId="a" fill="hsl(142, 71%, 45%)" name="Pagado %" />
                      <Bar dataKey="pendiente" stackId="a" fill="hsl(38, 92%, 50%)" name="Pendiente %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Financial Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Flujo de Caja</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Ingresos del Mes</span>
                      <span className="text-lg font-semibold text-success-600">
                        +{formatCurrency(stats?.monthlySales || "0")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Pagos Pendientes</span>
                      <span className="text-lg font-semibold text-warning-600">
                        -{formatCurrency(stats?.pendingPayments || "0")}
                      </span>
                    </div>
                    <div className="border-t pt-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-900">Flujo Neto</span>
                        <span className="text-xl font-bold text-primary-600">
                          {formatCurrency((parseFloat(stats?.monthlySales || "0") - parseFloat(stats?.pendingPayments || "0")).toString())}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Análisis de Rentabilidad</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Margen Bruto</span>
                      <span className="text-lg font-semibold">35%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Margen Neto</span>
                      <span className="text-lg font-semibold">22%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">ROI Promedio</span>
                      <span className="text-lg font-semibold text-success-600">185%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Export Dialog */}
        <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Exportar Reporte</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="reportType">Tipo de Reporte</Label>
                <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione el tipo de reporte" />
                  </SelectTrigger>
                  <SelectContent>
                    {reportTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Rango de Fechas</Label>
                <DatePickerWithRange date={dateRange} setDate={setDateRange} />
              </div>

              <div>
                <Label htmlFor="format">Formato de Exportación</Label>
                <Select value={exportFormat} onValueChange={setExportFormat}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="excel">Excel</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end space-x-4 pt-4">
                <Button variant="outline" onClick={() => setShowExportDialog(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={handleExport}
                  disabled={!selectedReportType}
                  className="bg-primary-500 hover:bg-primary-600"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

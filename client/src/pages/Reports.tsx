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
    <div className="py-4 md:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header - Mobile optimized */}
        <div className="mb-6">
          <div className="mb-4">
            <h2 className="text-xl md:text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100">
              Reportes y Análisis
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Rendimiento de la agencia
            </p>
          </div>
          
          {/* Mobile buttons */}
          <div className="flex flex-col md:flex-row gap-3">
            <Button 
              variant="outline" 
              className="flex items-center justify-center w-full md:w-auto h-12 md:h-auto text-sm"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </Button>
            <Button 
              onClick={() => setShowExportDialog(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center justify-center w-full md:w-auto h-12 md:h-auto text-sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar Reporte
            </Button>
          </div>
        </div>

        {/* Key Metrics Summary - Mobile grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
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

        {/* Report Tabs - Mobile optimized */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
            <TabsTrigger 
              value="overview" 
              className="text-xs md:text-sm py-3 px-2 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
            >
              Resumen
            </TabsTrigger>
            <TabsTrigger 
              value="sales" 
              className="text-xs md:text-sm py-3 px-2 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
            >
              Ventas
            </TabsTrigger>
            <TabsTrigger 
              value="clients" 
              className="text-xs md:text-sm py-3 px-2 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
            >
              Clientes
            </TabsTrigger>
            <TabsTrigger 
              value="financial" 
              className="text-xs md:text-sm py-3 px-2 data-[state=active]:bg-primary-500 data-[state=active]:text-white"
            >
              Financiero
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Sales Trend Chart - Mobile optimized */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tendencia de Ventas vs Meta</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 md:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={[]} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fontSize: 12 }}
                        interval="preserveStartEnd"
                      />
                      <YAxis 
                        tickFormatter={(value) => `$${value / 1000}k`}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip 
                        formatter={(value) => [`$${value.toLocaleString()}`, ""]}
                        contentStyle={{ fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="ventas" stroke="hsl(207, 90%, 54%)" strokeWidth={3} name="Ventas Reales" />
                      <Line type="monotone" dataKey="meta" stroke="hsl(142, 71%, 45%)" strokeWidth={3} strokeDasharray="5 5" name="Meta" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats Grid - Mobile optimized */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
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
                          data={[]}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}%`}
                        >
                          {[].map((entry, index) => (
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
                    <BarChart data={[]}>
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

            {/* Sales Summary - Mobile optimized cards */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Resumen de Ventas por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Mobile: Card layout */}
                <div className="block md:hidden space-y-3">
                  {[
                    { name: "Tours", ventas: 45, ingresos: 125000000, crecimiento: 15 },
                    { name: "Vuelos", ventas: 32, ingresos: 89000000, crecimiento: 8 },
                    { name: "Hoteles", ventas: 28, ingresos: 67000000, crecimiento: 22 }
                  ].map((product, index) => (
                    <div key={index} className="p-4 border rounded-xl bg-gray-50 dark:bg-gray-800">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-semibold text-gray-900 dark:text-white">{product.name}</h4>
                        <Badge className="bg-success-100 text-success-800">
                          +{product.crecimiento}%
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div>
                          <p className="text-xs text-muted-foreground">Ventas</p>
                          <p className="font-bold text-sm">{product.ventas}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Ingresos</p>
                          <p className="font-bold text-sm">{formatCurrency(product.ingresos.toString())}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Promedio</p>
                          <p className="font-bold text-sm">{formatCurrency((product.ingresos / product.ventas).toString())}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop: Table layout */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Categoría
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Ventas
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Ingresos
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Promedio
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Crecimiento
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                      {[
                        { name: "Tours", ventas: 45, ingresos: 125000000, crecimiento: 15 },
                        { name: "Vuelos", ventas: 32, ingresos: 89000000, crecimiento: 8 },
                        { name: "Hoteles", ventas: 28, ingresos: 67000000, crecimiento: 22 }
                      ].map((product, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                            {product.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                            {product.ventas}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                            {formatCurrency(product.ingresos.toString())}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                            {formatCurrency((product.ingresos / product.ventas).toString())}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <Badge className="bg-success-100 text-success-800">
                              +{product.crecimiento}%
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
                    <LineChart data={[]}>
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
                    <BarChart data={[]}>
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

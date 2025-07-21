import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

// Mock data for the chart - in a real app, this would come from an API
const mockChartData = [
  { month: "Ene", sales: 12000 },
  { month: "Feb", sales: 19000 },
  { month: "Mar", sales: 15000 },
  { month: "Abr", sales: 25000 },
  { month: "May", sales: 22000 },
  { month: "Jun", sales: 30000 },
];

export default function SalesChart() {
  // In a real implementation, you would fetch chart data from the API
  const { data: chartData, isLoading } = useQuery({
    queryKey: ["/api/dashboard/chart-data"],
    enabled: false, // Disable for now since we're using mock data
  });

  const data = chartData && Array.isArray(chartData) ? chartData : mockChartData;

  return (
    <Card className="lg:col-span-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
      <CardHeader className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Tendencia de Ventas</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">Últimos 6 meses</p>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data || []}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" stroke="currentColor" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 12, fill: "currentColor" }}
                  tickLine={{ stroke: "currentColor" }}
                  axisLine={{ stroke: "currentColor" }}
                />
                <YAxis 
                  tick={{ fontSize: 12, fill: "currentColor" }}
                  tickLine={{ stroke: "currentColor" }}
                  axisLine={{ stroke: "currentColor" }}
                  tickFormatter={(value) => `$${value / 1000}k`}
                />
                <Tooltip 
                  formatter={(value) => [`$${value.toLocaleString()}`, "Ventas"]}
                  labelStyle={{ color: "inherit" }}
                  contentStyle={{ 
                    backgroundColor: "var(--background)", 
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    color: "var(--foreground)"
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="hsl(207, 90%, 54%)" 
                  strokeWidth={2}
                  dot={{ fill: "hsl(207, 90%, 54%)", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: "hsl(207, 90%, 54%)", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

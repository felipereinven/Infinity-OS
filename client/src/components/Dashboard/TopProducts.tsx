import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Plane, Hotel } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/formatters";

interface TopProduct {
  name: string;
  sales: number;
  revenue: string;
}

export default function TopProducts() {
  const { data: stats, isLoading } = useQuery<{
    topProducts: TopProduct[];
  }>({
    queryKey: ["/api/dashboard/stats"],
  });

  const getProductIcon = (productName: string) => {
    const name = productName.toLowerCase();
    if (name.includes("tour") || name.includes("europa")) {
      return <MapPin className="text-primary-600 h-4 w-4" />;
    }
    if (name.includes("vuelo") || name.includes("flight")) {
      return <Plane className="text-success-600 h-4 w-4" />;
    }
    if (name.includes("hotel")) {
      return <Hotel className="text-warning-600 h-4 w-4" />;
    }
    return <MapPin className="text-primary-600 h-4 w-4" />;
  };

  const getProductIconBg = (productName: string) => {
    const name = productName.toLowerCase();
    if (name.includes("tour") || name.includes("europa")) {
      return "bg-primary-100";
    }
    if (name.includes("vuelo") || name.includes("flight")) {
      return "bg-success-100";
    }
    if (name.includes("hotel")) {
      return "bg-warning-100";
    }
    return "bg-primary-100";
  };

  const calculateProgress = (revenue: string, maxRevenue: number) => {
    const revenueNumber = parseFloat(revenue);
    return Math.round((revenueNumber / maxRevenue) * 100);
  };

  if (isLoading) {
    return (
      <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
        <CardHeader className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Productos Más Vendidos</h3>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const topProducts = stats?.topProducts || [];
  const maxRevenue = Math.max(...topProducts.map(p => parseFloat(p.revenue)));

  return (
    <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
      <CardHeader className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Productos Más Vendidos</h3>
      </CardHeader>
      <CardContent className="p-6">
        <div className="space-y-4">
          {topProducts.length === 0 ? (
            <p className="text-center text-gray-500 dark:text-gray-400 py-4">No hay datos de productos</p>
          ) : (
            topProducts.map((product, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 ${getProductIconBg(product.name)} rounded-lg flex items-center justify-center`}>
                    {getProductIcon(product.name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{product.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{product.sales} ventas</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{formatCurrency(product.revenue)}</p>
                  <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                    <div 
                      className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${calculateProgress(product.revenue, maxRevenue)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

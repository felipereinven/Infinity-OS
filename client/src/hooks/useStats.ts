import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api";

interface DashboardStats {
  activeClients: number;
  monthlySales: string;
  pendingPayments: string;
  weeklyTrips: number;
  recentSales: Array<{
    id: number;
    productName: string;
    totalAmount: string;
    status: string;
    client: {
      firstName: string;
      lastName: string;
    };
  }>;
  topProducts: Array<{
    name: string;
    sales: number;
    revenue: string;
  }>;
}

export function useStats() {
  return useQuery<DashboardStats>({
    queryKey: [dashboardApi.getStats()],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

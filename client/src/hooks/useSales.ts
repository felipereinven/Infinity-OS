import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { salesApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { Sale, InsertSale } from "@shared/schema";

export function useSales() {
  return useQuery<Array<Sale & { client: any; product?: any }>>({
    queryKey: [salesApi.getAll()],
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

export function useSale(id: number) {
  return useQuery<Sale & { client: any; product?: any; payments: any[] }>({
    queryKey: [salesApi.getById(id)],
    enabled: !!id,
  });
}

export function useCreateSale() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: salesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [salesApi.getAll()] });
      toast({
        title: "Venta creada",
        description: "La venta ha sido creada exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la venta.",
        variant: "destructive",
      });
    },
  });
}

export function useUpdateSale() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertSale> }) =>
      salesApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: [salesApi.getAll()] });
      queryClient.invalidateQueries({ queryKey: [salesApi.getById(id)] });
      toast({
        title: "Venta actualizada",
        description: "La venta ha sido actualizada exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar la venta.",
        variant: "destructive",
      });
    },
  });
}

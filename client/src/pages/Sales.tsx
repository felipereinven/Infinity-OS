import { useState, useEffect } from "react";
import { Plus, Edit, Eye, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DataTable from "@/components/Tables/DataTable";
import SaleForm from "@/components/Forms/SaleForm";
import PaymentForm from "@/components/Forms/PaymentForm";
import { useSales, useCreateSale, useUpdateSale } from "@/hooks/useSales";
import { paymentsApi } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatDate, formatCurrency, getStatusColor, getStatusText, formatFullName } from "@/lib/formatters";
import type { Sale, InsertSale, InsertPayment } from "@shared/schema";

export default function Sales() {
  const [showForm, setShowForm] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | undefined>();
  const [paymentSale, setPaymentSale] = useState<Sale | undefined>();

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: sales = [], isLoading } = useSales();
  const createSaleMutation = useCreateSale();
  const updateSaleMutation = useUpdateSale();

  const createPaymentMutation = useMutation({
    mutationFn: paymentsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sales"] });
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      setPaymentSale(undefined);
      toast({
        title: "Pago registrado",
        description: "El pago ha sido registrado exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo registrar el pago.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    console.log("Estado showForm cambió:", showForm);
  }, [showForm]);

  const handleCreate = (data: InsertSale) => {
    createSaleMutation.mutate(data, {
      onSuccess: () => {
        setShowForm(false);
      },
    });
  };

  const handleUpdate = (data: InsertSale) => {
    if (editingSale) {
      updateSaleMutation.mutate(
        { id: editingSale.id, data },
        {
          onSuccess: () => {
            setEditingSale(undefined);
          },
        }
      );
    }
  };

  const handlePayment = (data: InsertPayment) => {
    createPaymentMutation.mutate(data);
  };

  const columns = [
    {
      key: "client.name",
      title: "Cliente",
      render: (_: any, sale: any) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {formatFullName(sale.client?.firstName, sale.client?.lastName)}
          </div>
          {sale.client?.email && (
            <div className="text-sm text-gray-500 dark:text-gray-300">{sale.client.email}</div>
          )}
        </div>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: "productName",
      title: "Producto/Servicio",
      render: (value: string, sale: any) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-gray-100">{value}</div>
          {sale.product?.type && (
            <div className="text-sm text-gray-500 dark:text-gray-300 capitalize">{sale.product.type}</div>
          )}
        </div>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: "totalAmount",
      title: "Monto Total",
      render: (value: string) => (
        <div className="font-medium text-gray-900 dark:text-gray-100">{formatCurrency(value)}</div>
      ),
      sortable: true,
    },
    {
      key: "paidAmount",
      title: "Pagado",
      render: (value: string, sale: any) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-gray-100">{formatCurrency(value)}</div>
          <div className="text-sm text-gray-500 dark:text-gray-300">
            Pendiente: {formatCurrency(parseFloat(sale.totalAmount) - parseFloat(value))}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      title: "Estado",
      render: (value: string) => (
        <Badge className={`${getStatusColor(value)} text-xs font-semibold px-2 py-1`} variant="secondary">
          {getStatusText(value)}
        </Badge>
      ),
      filterable: true,
    },
    {
      key: "saleDate",
      title: "Fecha de Venta",
      render: (value: string) => formatDate(value),
      sortable: true,
    },
    {
      key: "travelDate",
      title: "Fecha de Viaje",
      render: (value: string) => value ? formatDate(value) : "-",
      sortable: true,
    },
  ];

  const actions = [
    {
      label: "Ver Detalles",
      onClick: (sale: Sale) => {
        console.log("Ver detalles de:", sale);
      },
    },
    {
      label: "Registrar Pago",
      onClick: (sale: Sale) => setPaymentSale(sale),
    },
    {
      label: "Editar",
      onClick: (sale: Sale) => setEditingSale(sale),
    },
  ];

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Ventas
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona las ventas y servicios de la agencia
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button 
              onClick={() => {
                console.log("Botón Nueva Venta clickeado");
                setShowForm(true);
              }}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nueva Venta
            </Button>
          </div>
        </div>

        {/* Sales Table */}
        <DataTable
          data={sales}
          columns={columns}
          title={`Ventas (${sales.length})`}
          loading={isLoading}
          searchPlaceholder="Buscar por cliente, producto..."
          actions={actions}
        />

        {/* Create Sale Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="new-sale-dialog">
            <SaleForm
              onSubmit={handleCreate}
              loading={createSaleMutation.isPending}
              onCancel={() => setShowForm(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Sale Dialog */}
        <Dialog open={!!editingSale} onOpenChange={() => setEditingSale(undefined)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="edit-sale-dialog">
            {editingSale && (
              <SaleForm
                sale={editingSale}
                onSubmit={handleUpdate}
                loading={updateSaleMutation.isPending}
                onCancel={() => setEditingSale(undefined)}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Payment Dialog */}
        <Dialog open={!!paymentSale} onOpenChange={() => setPaymentSale(undefined)}>
          <DialogContent className="max-w-lg" aria-describedby="payment-dialog">
            {paymentSale && (
              <PaymentForm
                saleId={paymentSale.id}
                onSubmit={handlePayment}
                loading={createPaymentMutation.isPending}
                onCancel={() => setPaymentSale(undefined)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

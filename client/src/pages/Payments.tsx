import { useState } from "react";
import { Plus, Eye, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DataTable from "@/components/Tables/DataTable";
import PaymentForm from "@/components/Forms/PaymentForm";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate, formatCurrency, formatFullName } from "@/lib/formatters";
import type { Payment, InsertPayment } from "@shared/schema";

export default function Payments() {
  const [showForm, setShowForm] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: payments = [], isLoading } = useQuery<Array<Payment & { sale?: any }>>({
    queryKey: [paymentsApi.getAll()],
  });

  const createPaymentMutation = useMutation({
    mutationFn: paymentsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [paymentsApi.getAll()] });
      setShowForm(false);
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

  const handleCreate = (data: InsertPayment) => {
    createPaymentMutation.mutate(data);
  };

  // Calculate summary statistics
  const totalPayments = payments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0);
  const todayPayments = payments.filter(payment => {
    const paymentDate = new Date(payment.paymentDate);
    const today = new Date();
    return paymentDate.toDateString() === today.toDateString();
  });
  const todayTotal = todayPayments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0);

  const getPaymentMethodLabel = (method: string) => {
    const methods: { [key: string]: string } = {
      cash: "Efectivo",
      card: "Tarjeta",
      transfer: "Transferencia",
      check: "Cheque",
      other: "Otro",
    };
    return methods[method] || method;
  };

  const columns = [
    {
      key: "paymentDate",
      title: "Fecha",
      render: (value: string) => formatDate(value),
      sortable: true,
    },
    {
      key: "amount",
      title: "Monto",
      render: (value: string) => (
        <div className="font-medium text-gray-900 dark:text-gray-100">{formatCurrency(value)}</div>
      ),
      sortable: true,
    },
    {
      key: "paymentMethod",
      title: "Método",
      render: (value: string) => getPaymentMethodLabel(value),
      filterable: true,
    },
    {
      key: "reference",
      title: "Referencia",
      render: (value: string) => value || "-",
    },
    {
      key: "sale",
      title: "Venta Relacionada",
      render: (_, payment: any) => (
        <div>
          {payment.sale ? (
            <>
              <div className="font-medium text-gray-900 dark:text-gray-100">{payment.sale.productName}</div>
              <div className="text-sm text-gray-500 dark:text-gray-300">
                {payment.sale.client && formatFullName(payment.sale.client.firstName, payment.sale.client.lastName)}
              </div>
            </>
          ) : (
            "-"
          )}
        </div>
      ),
    },
    {
      key: "notes",
      title: "Notas",
      render: (value: string) => value ? (
        <span className="text-sm text-gray-600 dark:text-gray-300">{value.substring(0, 50)}{value.length > 50 ? "..." : ""}</span>
      ) : "-",
    },
  ];

  const actions = [
    {
      label: "Ver Detalles",
      onClick: (payment: Payment) => {
        console.log("Ver detalles de:", payment);
      },
    },
    {
      label: "Descargar Comprobante",
      onClick: (payment: Payment) => {
        console.log("Descargar comprobante:", payment);
      },
    },
  ];

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Cobros y Pagos
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona todos los pagos recibidos de los clientes
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4 space-x-3">
            <Button variant="outline" className="flex items-center">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Registrar Pago
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Cobrado</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(totalPayments)}</div>
              <p className="text-xs text-muted-foreground">
                {payments.length} pagos registrados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cobrado Hoy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(todayTotal)}</div>
              <p className="text-xs text-muted-foreground">
                {todayPayments.length} pagos hoy
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Promedio por Pago</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(payments.length ? totalPayments / payments.length : 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                Últimos 30 días
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Payments Table */}
        <DataTable
          data={payments}
          columns={columns}
          title={`Pagos Registrados (${payments.length})`}
          loading={isLoading}
          searchPlaceholder="Buscar por cliente, referencia..."
          actions={actions}
        />

        {/* Create Payment Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-lg">
            <PaymentForm
              onSubmit={handleCreate}
              loading={createPaymentMutation.isPending}
              onCancel={() => setShowForm(false)}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

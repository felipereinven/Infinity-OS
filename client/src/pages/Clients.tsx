import { useState } from "react";
import { Plus, Edit, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import DataTable from "@/components/Tables/DataTable";
import ClientForm from "@/components/Forms/ClientForm";
import { useClients, useCreateClient, useUpdateClient, useDeleteClient } from "@/hooks/useClients";
import { formatDate, formatPhoneNumber, formatFullName } from "@/lib/formatters";
import type { Client, InsertClient } from "@shared/schema";

export default function Clients() {
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | undefined>();
  const [deleteClient, setDeleteClient] = useState<Client | undefined>();

  const { data: clients = [], isLoading } = useClients();
  const createClientMutation = useCreateClient();
  const updateClientMutation = useUpdateClient();
  const deleteClientMutation = useDeleteClient();

  const handleCreate = (data: InsertClient) => {
    createClientMutation.mutate(data, {
      onSuccess: () => {
        setShowForm(false);
      },
    });
  };

  const handleUpdate = (data: InsertClient) => {
    if (editingClient) {
      updateClientMutation.mutate(
        { id: editingClient.id, data },
        {
          onSuccess: () => {
            setEditingClient(undefined);
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (deleteClient) {
      deleteClientMutation.mutate(deleteClient.id, {
        onSuccess: () => {
          setDeleteClient(undefined);
        },
      });
    }
  };

  const columns = [
    {
      key: "name",
      title: "Nombre",
      render: (_: any, client: Client) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {formatFullName(client.firstName, client.lastName)}
          </div>
          {client.email && (
            <div className="text-sm text-gray-500 dark:text-gray-300">{client.email}</div>
          )}
        </div>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: "phone",
      title: "Teléfono",
      render: (value: string) => formatPhoneNumber(value),
      filterable: true,
    },
    {
      key: "document",
      title: "Documento",
      render: (value: string, client: Client) => (
        <div>
          <div className="text-sm text-gray-900 dark:text-gray-100">{value}</div>
          {client.documentType && (
            <div className="text-xs text-gray-500 dark:text-gray-300 uppercase">{client.documentType}</div>
          )}
        </div>
      ),
    },
    {
      key: "city",
      title: "Ubicación",
      render: (value: string, client: Client) => (
        <div>
          {value && <div className="text-sm text-gray-900 dark:text-gray-100">{value}</div>}
          {client.country && <div className="text-xs text-gray-500 dark:text-gray-300">{client.country}</div>}
        </div>
      ),
      filterable: true,
    },
    {
      key: "createdAt",
      title: "Fecha de Registro",
      render: (value: string) => formatDate(value),
      sortable: true,
    },
  ];

  const actions = [
    {
      label: "Ver Detalles",
      onClick: (client: Client) => {
        // Navigate to client detail view
        console.log("Ver detalles de:", client);
      },
    },
    {
      label: "Editar",
      onClick: (client: Client) => setEditingClient(client),
    },
    {
      label: "Eliminar",
      onClick: (client: Client) => setDeleteClient(client),
      variant: "destructive" as const,
    },
  ];

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Clientes
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona la base de datos de clientes de la agencia
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Cliente
            </Button>
          </div>
        </div>

        {/* Clients Table */}
        <DataTable
          data={clients}
          columns={columns}
          title={`Clientes (${clients.length})`}
          loading={isLoading}
          searchPlaceholder="Buscar por nombre, email, teléfono..."
          actions={actions}
        />

        {/* Create Client Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <ClientForm
              onSubmit={handleCreate}
              loading={createClientMutation.isPending}
              onCancel={() => setShowForm(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Client Dialog */}
        <Dialog open={!!editingClient} onOpenChange={() => setEditingClient(undefined)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {editingClient && (
              <ClientForm
                client={editingClient}
                onSubmit={handleUpdate}
                loading={updateClientMutation.isPending}
                onCancel={() => setEditingClient(undefined)}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteClient} onOpenChange={() => setDeleteClient(undefined)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. Se eliminará permanentemente el cliente{" "}
                <strong>
                  {deleteClient && formatFullName(deleteClient.firstName, deleteClient.lastName)}
                </strong>{" "}
                y todos sus datos asociados.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700"
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

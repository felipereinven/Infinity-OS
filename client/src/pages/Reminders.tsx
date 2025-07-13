import { useState } from "react";
import { Plus, Check, Clock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DataTable from "@/components/Tables/DataTable";
import ReminderForm from "@/components/Forms/ReminderForm";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { remindersApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDateTime, formatRelativeDate, formatFullName } from "@/lib/formatters";
import type { Reminder, InsertReminder } from "@shared/schema";

export default function Reminders() {
  const [showForm, setShowForm] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | undefined>();

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: reminders = [], isLoading } = useQuery<Array<Reminder & { client?: any; sale?: any }>>({
    queryKey: [remindersApi.getAll()],
  });

  const createReminderMutation = useMutation({
    mutationFn: remindersApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [remindersApi.getAll()] });
      queryClient.invalidateQueries({ queryKey: [remindersApi.getUpcoming()] });
      setShowForm(false);
      toast({
        title: "Recordatorio creado",
        description: "El recordatorio ha sido creado exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear el recordatorio.",
        variant: "destructive",
      });
    },
  });

  const completeReminderMutation = useMutation({
    mutationFn: remindersApi.complete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [remindersApi.getAll()] });
      queryClient.invalidateQueries({ queryKey: [remindersApi.getUpcoming()] });
      toast({
        title: "Recordatorio completado",
        description: "El recordatorio ha sido marcado como completado.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo completar el recordatorio.",
        variant: "destructive",
      });
    },
  });

  const handleCreate = (data: InsertReminder) => {
    createReminderMutation.mutate(data);
  };

  const handleComplete = (reminder: any) => {
    completeReminderMutation.mutate(reminder.id);
  };

  // Calculate summary statistics
  const activeReminders = reminders.filter(r => !r.isCompleted);
  const overdue = reminders.filter(r => !r.isCompleted && new Date(r.reminderDate) < new Date());
  const upcoming = reminders.filter(r => {
    const reminderDate = new Date(r.reminderDate);
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return !r.isCompleted && reminderDate >= now && reminderDate <= nextWeek;
  });

  const getReminderTypeLabel = (type: string) => {
    const types: { [key: string]: string } = {
      payment: "Pago",
      travel: "Viaje",
      follow_up: "Seguimiento",
      check_in: "Check-in",
      other: "Otro",
    };
    return types[type] || type;
  };

  const getReminderPriority = (reminder: any) => {
    const now = new Date();
    const reminderDate = new Date(reminder.reminderDate);
    
    if (reminder.isCompleted) return "completed";
    if (reminderDate < now) return "overdue";
    if (reminderDate <= new Date(now.getTime() + 24 * 60 * 60 * 1000)) return "urgent";
    return "normal";
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "overdue":
        return "bg-red-100 text-red-800";
      case "urgent":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-blue-100 text-blue-800";
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case "overdue":
        return "Vencido";
      case "urgent":
        return "Urgente";
      case "completed":
        return "Completado";
      default:
        return "Pendiente";
    }
  };

  const columns = [
    {
      key: "priority",
      title: "Estado",
      render: (_, reminder: any) => {
        const priority = getReminderPriority(reminder);
        return (
          <Badge className={`${getPriorityColor(priority)} text-xs font-semibold px-2 py-1`} variant="secondary">
            {getPriorityLabel(priority)}
          </Badge>
        );
      },
      filterable: true,
    },
    {
      key: "type",
      title: "Tipo",
      render: (value: string) => getReminderTypeLabel(value),
      filterable: true,
    },
    {
      key: "title",
      title: "Título",
      render: (value: string, reminder: any) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-gray-100">{value}</div>
          {reminder.description && (
            <div className="text-sm text-gray-500 dark:text-gray-300">
              {reminder.description.substring(0, 60)}{reminder.description.length > 60 ? "..." : ""}
            </div>
          )}
        </div>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: "client",
      title: "Cliente",
      render: (_, reminder: any) => (
        <div>
          {reminder.client ? (
            <div className="text-sm text-gray-900 dark:text-gray-100">
              {formatFullName(reminder.client.firstName, reminder.client.lastName)}
            </div>
          ) : (
            "-"
          )}
        </div>
      ),
    },
    {
      key: "reminderDate",
      title: "Fecha y Hora",
      render: (value: string) => (
        <div>
          <div className="text-sm text-gray-900 dark:text-gray-100">{formatDateTime(value)}</div>
          <div className="text-xs text-gray-500 dark:text-gray-300">{formatRelativeDate(value)}</div>
        </div>
      ),
      sortable: true,
    },
  ];

  const actions = [
    {
      label: "Marcar como Completado",
      onClick: handleComplete,
    },
    {
      label: "Editar",
      onClick: (reminder: Reminder) => setEditingReminder(reminder),
    },
  ];

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Recordatorios
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona recordatorios automáticos y manuales
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Recordatorio
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Activos</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeReminders.length}</div>
              <p className="text-xs text-muted-foreground">
                Recordatorios pendientes
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vencidos</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{overdue.length}</div>
              <p className="text-xs text-muted-foreground">
                Requieren atención
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Esta Semana</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{upcoming.length}</div>
              <p className="text-xs text-muted-foreground">
                Próximos 7 días
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completados</CardTitle>
              <Check className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {reminders.filter(r => r.isCompleted).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Este mes
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Reminders Table */}
        <DataTable
          data={reminders}
          columns={columns}
          title={`Recordatorios (${reminders.length})`}
          loading={isLoading}
          searchPlaceholder="Buscar por título, cliente..."
          actions={actions}
        />

        {/* Create Reminder Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <ReminderForm
              onSubmit={handleCreate}
              loading={createReminderMutation.isPending}
              onCancel={() => setShowForm(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Reminder Dialog */}
        <Dialog open={!!editingReminder} onOpenChange={() => setEditingReminder(undefined)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {editingReminder && (
              <ReminderForm
                reminder={editingReminder}
                onSubmit={(data) => {
                  // Would implement update functionality here
                  console.log("Update reminder:", data);
                  setEditingReminder(undefined);
                }}
                loading={false}
                onCancel={() => setEditingReminder(undefined)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

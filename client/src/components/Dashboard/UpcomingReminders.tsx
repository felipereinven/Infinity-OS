import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface Reminder {
  id: number;
  type: string;
  title: string;
  description: string;
  reminderDate: string;
  client?: {
    firstName: string;
    lastName: string;
  };
  sale?: {
    productName: string;
  };
}

export default function UpcomingReminders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reminders, isLoading } = useQuery<Reminder[]>({
    queryKey: ["/api/reminders/upcoming"],
  });

  const completeReminderMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PUT", `/api/reminders/${id}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reminders/upcoming"] });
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

  const getPriorityColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "payment":
        return "bg-red-500";
      case "travel":
        return "bg-yellow-500";
      case "follow_up":
        return "bg-blue-500";
      default:
        return "bg-gray-500";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Hoy";
    if (diffDays === 1) return "Mañana";
    if (diffDays === -1) return "Ayer";
    if (diffDays < 0) return `Hace ${Math.abs(diffDays)} días`;
    return `En ${diffDays} días`;
  };

  const formatFullDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
        <CardHeader className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Recordatorios Próximos</h3>
            <Button variant="ghost" size="sm" className="text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300">
              Gestionar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-6 py-4 space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const upcomingReminders = reminders?.slice(0, 3) || [];

  return (
    <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
      <CardHeader className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Recordatorios Próximos</h3>
          <Button variant="ghost" size="sm" className="text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300">
            Gestionar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-6 py-4 space-y-4">
        {upcomingReminders.length === 0 ? (
          <p className="text-center text-gray-500 dark:text-gray-400 py-4">No hay recordatorios próximos</p>
        ) : (
          upcomingReminders.map((reminder) => (
            <div key={reminder.id} className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex-shrink-0 mt-0.5">
                <div className={`w-2 h-2 ${getPriorityColor(reminder.type)} rounded-full`} />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{reminder.title}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-300">{reminder.description}</p>
                  </div>
                  <div className="text-right ml-2">
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-400">{formatDate(reminder.reminderDate)}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatFullDate(reminder.reminderDate)}</p>
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:hover:text-gray-100 p-1"
                  onClick={() => completeReminderMutation.mutate(reminder.id)}
                  disabled={completeReminderMutation.isPending}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

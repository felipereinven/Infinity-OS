import { X, AlertTriangle, Info, CheckCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Notification {
  id: string;
  type: "warning" | "info" | "success" | "error";
  title: string;
  message: string;
  time: string;
}

// Mock notifications - in a real app, these would come from an API
const mockNotifications: Notification[] = [
  {
    id: "1",
    type: "warning",
    title: "Pago vencido",
    message: "Ana Martínez - Tour Europa ($1,500)",
    time: "Hace 2 horas",
  },
  {
    id: "2",
    type: "info",
    title: "Recordatorio de viaje",
    message: "Carlos Rodríguez - Vuelo mañana 8:00 AM",
    time: "Hace 1 hora",
  },
  {
    id: "3",
    type: "success",
    title: "Pago recibido",
    message: "Miguel Sanchez - Paquete Caribe ($2,800)",
    time: "Hace 3 horas",
  },
];

export default function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="text-yellow-600 h-4 w-4" />;
      case "info":
        return <Info className="text-blue-600 h-4 w-4" />;
      case "success":
        return <CheckCircle className="text-green-600 h-4 w-4" />;
      case "error":
        return <AlertTriangle className="text-red-600 h-4 w-4" />;
      default:
        return <Info className="text-blue-600 h-4 w-4" />;
    }
  };

  const getNotificationBg = (type: string) => {
    switch (type) {
      case "warning":
        return "bg-yellow-50 border-yellow-200";
      case "info":
        return "bg-blue-50 border-blue-200";
      case "success":
        return "bg-green-50 border-green-200";
      case "error":
        return "bg-red-50 border-red-200";
      default:
        return "bg-blue-50 border-blue-200";
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={onClose}
        />
        <section className="absolute right-0 top-0 h-full w-full max-w-sm bg-white shadow-xl">
          <div className="flex h-full flex-col">
            {/* Header */}
            <div className="bg-white px-4 py-6 sm:px-6 border-b border-gray-200">
              <div className="flex items-start justify-between">
                <h2 className="text-lg font-medium text-gray-900">Notificaciones</h2>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600"
                  onClick={onClose}
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Notifications */}
            <div className="flex-1 overflow-y-auto">
              <ScrollArea className="h-full px-4 py-6 sm:px-6">
                <div className="space-y-4">
                  {mockNotifications.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">
                      No hay notificaciones
                    </p>
                  ) : (
                    mockNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`flex items-start space-x-3 p-3 border rounded-lg ${getNotificationBg(notification.type)}`}
                      >
                        <div className="flex-shrink-0">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-600">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {notification.time}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

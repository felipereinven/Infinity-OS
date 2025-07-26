import { Link, useLocation } from "wouter";
import { 
  Home, 
  Users, 
  ShoppingCart, 
  CreditCard, 
  MoreHorizontal,
  Bell,
  FileText,
  BarChart3,
  Settings
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface MobileBottomNavProps {
  setIsAIAssistantOpen: (open: boolean) => void;
  setIsNotificationPanelOpen: (open: boolean) => void;
  setIsSettingsPanelOpen: (open: boolean) => void;
}

const mainNavItems = [
  { name: "Dashboard", href: "/dashboard", icon: Home, label: "Inicio" },
  { name: "Clientes", href: "/clients", icon: Users, label: "Clientes" },
  { name: "Ventas", href: "/sales", icon: ShoppingCart, label: "Ventas" },
  { name: "Cobros", href: "/payments", icon: CreditCard, label: "Cobros" },
];

const moreNavItems = [
  { name: "Itinerarios", href: "/itineraries", icon: FileText, label: "Itinerarios" },
  { name: "Recordatorios", href: "/reminders", icon: Bell, label: "Recordatorios" },
  { name: "Documentos", href: "/documents", icon: FileText, label: "Documentos" },
  { name: "Reportes", href: "/reports", icon: BarChart3, label: "Reportes" },
  { name: "Asesores", href: "/sales-advisors", icon: Users, label: "Asesores" },
];

export default function MobileBottomNav({ 
  setIsAIAssistantOpen, 
  setIsNotificationPanelOpen, 
  setIsSettingsPanelOpen 
}: MobileBottomNavProps) {
  const [location] = useLocation();

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return location === "/" || location === "/dashboard";
    }
    return location.startsWith(href);
  };

  const isMoreActive = moreNavItems.some(item => isActive(item.href));

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 px-2 py-1 safe-area-padding-bottom">
      <div className="flex items-center justify-around">
        {/* Main navigation items */}
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          
          return (
            <Link key={item.name} href={item.href}>
              <button
                className={cn(
                  "flex flex-col items-center justify-center py-2 px-3 rounded-lg transition-all duration-200 min-w-[60px]",
                  active
                    ? "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                )}
              >
                <Icon className="h-5 w-5 mb-1" />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            </Link>
          );
        })}

        {/* More menu dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "flex flex-col items-center justify-center py-2 px-3 rounded-lg transition-all duration-200 min-w-[60px]",
                isMoreActive
                  ? "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
              )}
            >
              <MoreHorizontal className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">Más</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            align="end" 
            className="w-56 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
          >
            {moreNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <DropdownMenuItem key={item.name} asChild>
                  <Link href={item.href}>
                    <div className="flex items-center w-full px-2 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer">
                      <Icon className="h-4 w-4 mr-3 text-gray-500 dark:text-gray-400" />
                      <span className="text-gray-700 dark:text-gray-300">{item.label}</span>
                    </div>
                  </Link>
                </DropdownMenuItem>
              );
            })}
            
            <div className="border-t border-gray-200 dark:border-gray-600 my-1"></div>
            
            {/* Quick actions */}
            <DropdownMenuItem 
              onClick={() => setIsNotificationPanelOpen(true)}
              className="cursor-pointer"
            >
              <div className="flex items-center w-full px-2 py-2">
                <Bell className="h-4 w-4 mr-3 text-gray-500 dark:text-gray-400" />
                <span className="text-gray-700 dark:text-gray-300">Notificaciones</span>
              </div>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => setIsSettingsPanelOpen(true)}
              className="cursor-pointer"
            >
              <div className="flex items-center w-full px-2 py-2">
                <Settings className="h-4 w-4 mr-3 text-gray-500 dark:text-gray-400" />
                <span className="text-gray-700 dark:text-gray-300">Configuración</span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
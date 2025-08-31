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
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 safe-area-padding-bottom backdrop-blur-md bg-opacity-95 dark:bg-opacity-95">
      <div className="flex items-center justify-around px-2 py-2">
        {/* Main navigation items */}
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          
          return (
            <Link key={item.name} href={item.href}>
              <button
                className={cn(
                  "flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all duration-300 min-w-[64px] active:scale-95",
                  active
                    ? "bg-primary-500 text-white shadow-lg shadow-primary-200 dark:shadow-primary-800/30"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 active:bg-gray-100 dark:active:bg-gray-800"
                )}
              >
                <Icon className={cn("h-5 w-5 mb-1", active && "animate-pulse")} />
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
                "flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all duration-300 min-w-[64px] active:scale-95",
                isMoreActive
                  ? "bg-primary-500 text-white shadow-lg shadow-primary-200 dark:shadow-primary-800/30"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 active:bg-gray-100 dark:active:bg-gray-800"
              )}
            >
              <MoreHorizontal className={cn("h-5 w-5 mb-1", isMoreActive && "animate-pulse")} />
              <span className="text-xs font-medium">Más</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            align="end" 
            className="w-64 mb-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl"
          >
            {moreNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <DropdownMenuItem key={item.name} asChild>
                  <Link href={item.href}>
                    <div className={cn(
                      "flex items-center w-full px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl cursor-pointer transition-all duration-200",
                      active && "bg-primary-50 dark:bg-primary-900/20"
                    )}>
                      <Icon className={cn(
                        "h-5 w-5 mr-3",
                        active ? "text-primary-600 dark:text-primary-400" : "text-gray-500 dark:text-gray-400"
                      )} />
                      <span className={cn(
                        "font-medium",
                        active ? "text-primary-600 dark:text-primary-400" : "text-gray-700 dark:text-gray-300"
                      )}>{item.label}</span>
                    </div>
                  </Link>
                </DropdownMenuItem>
              );
            })}
            
            <div className="border-t border-gray-200 dark:border-gray-600 my-2"></div>
            
            {/* Quick actions */}
            <DropdownMenuItem 
              onClick={() => setIsNotificationPanelOpen(true)}
              className="cursor-pointer"
            >
              <div className="flex items-center w-full px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-all duration-200">
                <Bell className="h-5 w-5 mr-3 text-gray-500 dark:text-gray-400" />
                <span className="text-gray-700 dark:text-gray-300 font-medium">Notificaciones</span>
              </div>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={() => setIsSettingsPanelOpen(true)}
              className="cursor-pointer"
            >
              <div className="flex items-center w-full px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-all duration-200">
                <Settings className="h-5 w-5 mr-3 text-gray-500 dark:text-gray-400" />
                <span className="text-gray-700 dark:text-gray-300 font-medium">Configuración</span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
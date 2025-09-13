import { Link, useLocation } from "wouter";
import { 
  ChartLine, 
  Users, 
  ShoppingCart, 
  CreditCard, 
  MapPin, 
  Bell, 
  FileText, 
  BarChart3,
  Globe,
  Settings,
  Trophy,
  Shield,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Target,
  MessageSquare,
  Plug
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Skeleton } from "@/components/ui/skeleton";

interface SidebarProps {
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  setIsSettingsPanelOpen: (open: boolean) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: ChartLine },
  { name: "CRM Pipeline", href: "/crm", icon: Target },
  { name: "Chat Inbox", href: "/crm/chat-inbox", icon: MessageSquare },
  { name: "Integraciones", href: "/integrations", icon: Plug },
  { name: "Clientes", href: "/clients", icon: Users },
  { name: "Ventas", href: "/sales", icon: ShoppingCart },
  { name: "Cobros", href: "/payments", icon: CreditCard },
  { name: "Itinerarios", href: "/itineraries", icon: MapPin },
  { name: "Recordatorios", href: "/reminders", icon: Bell },
  { name: "Documentos", href: "/documents", icon: FileText },
  { name: "Reportes", href: "/reports", icon: BarChart3 },
  { name: "Asesores", href: "/sales-advisors", icon: Trophy },
  { name: "Academia", href: "/academy", icon: BookOpen },
];

export default function Sidebar({ isMobileMenuOpen, setIsMobileMenuOpen, setIsSettingsPanelOpen, isCollapsed, setIsCollapsed }: SidebarProps) {
  const [location] = useLocation();
  const { data: currentUser, isLoading: isLoadingUser } = useCurrentUser();

  return (
    <>
      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transform transition-all duration-300 md:translate-x-0 md:static md:inset-0",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full",
        isCollapsed ? "w-16" : "w-64"
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center flex-shrink-0 px-4 py-5 relative">
            <div className="relative w-8 h-8 mr-3">
              <Globe className="w-8 h-8 text-primary-500 dark:text-primary-400" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-accent-orange rounded-full animate-pulse"></div>
            </div>
            {!isCollapsed && (
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 transition-opacity duration-300">
                Infinity TravelOS
              </h1>
            )}
            
            {/* Collapse/Expand Button - Only visible on desktop */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={cn(
                "absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 hidden md:flex items-center justify-center",
                "z-10"
              )}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
            <TooltipProvider>
              {/* Super Admin Panel - Only show for super_admin role */}
              {currentUser?.role === 'super_admin' && (
                (() => {
                  const isActive = location === '/admin';
                  const navItem = (
                    <Link key="admin" href="/admin" className={cn(
                      "group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors",
                      isActive
                        ? "bg-red-50 dark:bg-red-900/20 border-r-4 border-red-500 text-red-700 dark:text-red-300"
                        : "text-gray-600 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100",
                      isCollapsed ? "justify-center" : ""
                    )}>
                      <Settings className={cn(
                        "flex-shrink-0 h-5 w-5",
                        !isCollapsed ? "mr-3" : "",
                        isActive
                          ? "text-red-500 dark:text-red-400"
                          : "text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-300"
                      )} />
                      {!isCollapsed && (
                        <span className="transition-opacity duration-300">Super Admin</span>
                      )}
                    </Link>
                  );
                  
                  if (isCollapsed) {
                    return (
                      <Tooltip key="admin" delayDuration={0}>
                        <TooltipTrigger asChild>
                          {navItem}
                        </TooltipTrigger>
                        <TooltipContent side="right" className="font-medium">
                          Super Admin
                        </TooltipContent>
                      </Tooltip>
                    );
                  }
                  
                  return navItem;
                })()
              )}
              
              {navigation.map((item) => {
                const isActive = location === item.href;
                const Icon = item.icon;
                
                const navItem = (
                  <Link key={item.name} href={item.href} className={cn(
                    "group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors",
                    isActive
                      ? "bg-primary-50 dark:bg-primary-900/20 border-r-4 border-primary-500 text-primary-700 dark:text-primary-300"
                      : "text-gray-600 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100",
                    isCollapsed ? "justify-center" : ""
                  )}>
                    <Icon className={cn(
                      "flex-shrink-0 h-5 w-5",
                      !isCollapsed ? "mr-3" : "",
                      isActive
                        ? "text-primary-500 dark:text-primary-400"
                        : "text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-300"
                    )} />
                    {!isCollapsed && (
                      <span className="transition-opacity duration-300">{item.name}</span>
                    )}
                  </Link>
                );
                
                if (isCollapsed) {
                  return (
                    <Tooltip key={item.name} delayDuration={0}>
                      <TooltipTrigger asChild>
                        {navItem}
                      </TooltipTrigger>
                      <TooltipContent side="right" className="font-medium">
                        {item.name}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                
                return navItem;
              })}
            </TooltipProvider>
          </nav>

          {/* User info */}
          <div className="flex-shrink-0 flex border-t border-gray-200 dark:border-gray-800 p-4">
            <div className={cn("flex items-center w-full", isCollapsed ? "justify-center" : "")}>
              {isLoadingUser ? (
                <div className="flex items-center w-full">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  {!isCollapsed && (
                    <>
                      <div className="ml-3 flex-1">
                        <Skeleton className="h-4 w-20 mb-1" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                      <div className="ml-auto">
                        <Skeleton className="h-6 w-6 rounded-md" />
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <>
                  {isCollapsed ? (
                    <TooltipProvider>
                      <Tooltip delayDuration={0}>
                        <TooltipTrigger asChild>
                          <button
                            className="focus:outline-none"
                            onClick={() => setIsSettingsPanelOpen(true)}
                          >
                            <Avatar className="h-9 w-9">
                              <AvatarImage 
                                src={currentUser?.avatar} 
                                alt={`${currentUser?.firstName || 'Usuario'} ${currentUser?.lastName || 'administrador'}`}
                                className="object-cover"
                              />
                              <AvatarFallback className="bg-primary-100 text-primary-600 font-semibold text-sm">
                                {(currentUser?.firstName || 'U').charAt(0)}
                                {(currentUser?.lastName || '').charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="font-medium">
                          {currentUser?.firstName || 'Usuario'} {currentUser?.lastName || ''}
                          <br />
                          <span className="text-xs opacity-75">{currentUser?.role || 'Administrador'}</span>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : (
                    <div>
                      <Avatar className="h-9 w-9">
                        <AvatarImage 
                          src={currentUser?.avatar} 
                          alt={`${currentUser?.firstName || 'Usuario'} ${currentUser?.lastName || 'administrador'}`}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-primary-100 text-primary-600 font-semibold text-sm">
                          {(currentUser?.firstName || 'U').charAt(0)}
                          {(currentUser?.lastName || '').charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                  )}
                  
                  {!isCollapsed && (
                    <>
                      <div className="ml-3 flex-1">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                          {currentUser?.firstName || 'Usuario'} {currentUser?.lastName || ''}
                        </p>
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          {currentUser?.role || 'Administrador'}
                        </p>
                      </div>
                      <div className="ml-auto flex space-x-1">
                        <Link href="/admin" className="p-1 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-gray-200 dark:hover:bg-gray-800 transition-colors" title="Administración del Sistema">
                          <Shield className="h-5 w-5" />
                        </Link>
                        <button 
                          className="p-1 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-gray-200 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => setIsSettingsPanelOpen(true)}
                          title="Configuración Personal"
                        >
                          <Settings className="h-5 w-5" />
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

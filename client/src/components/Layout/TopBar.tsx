import { Search, Bot, Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface TopBarProps {
  setIsAIAssistantOpen: (open: boolean) => void;
  setIsNotificationPanelOpen: (open: boolean) => void;
  setIsMobileMenuOpen: (open: boolean) => void;
}

export default function TopBar({ 
  setIsAIAssistantOpen, 
  setIsNotificationPanelOpen, 
  setIsMobileMenuOpen 
}: TopBarProps) {
  return (
    <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-800">
      {/* Mobile menu button */}
      <button
        type="button"
        className="px-4 border-r border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 md:hidden"
        onClick={() => setIsMobileMenuOpen(true)}
      >
        <Menu className="h-6 w-6" />
      </button>

      <div className="flex-1 px-4 flex justify-between items-center">
        {/* Search */}
        <div className="flex-1 flex max-w-md">
          <div className="relative w-full text-gray-400 dark:text-gray-300 focus-within:text-gray-600 dark:focus-within:text-gray-200">
            <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none pl-3">
              <Search className="h-5 w-5" />
            </div>
            <Input
              className="block w-full pl-10 pr-3 py-2 border-0 bg-transparent placeholder-gray-500 dark:placeholder-gray-400 focus:ring-0 focus:placeholder-gray-400 dark:focus:placeholder-gray-300"
              placeholder="Buscar clientes, ventas, documentos..."
              type="search"
            />
          </div>
        </div>

        {/* Right side buttons */}
        <div className="ml-4 flex items-center space-x-4">
          {/* AI Assistant Toggle */}
          <Button 
            onClick={() => setIsAIAssistantOpen(true)}
            className="bg-primary-500 hover:bg-primary-600 text-white"
          >
            <Bot className="h-4 w-4 mr-2" />
            Infinity AI
          </Button>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notifications */}
          <button
            className="text-gray-400 hover:text-gray-500 dark:text-gray-300 dark:hover:text-gray-200 relative"
            onClick={() => setIsNotificationPanelOpen(true)}
          >
            <Bell className="h-6 w-6" />
            <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center p-0">
              3
            </Badge>
          </button>
        </div>
      </div>
    </div>
  );
}

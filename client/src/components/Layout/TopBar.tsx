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
    <div className="fixed top-0 left-0 right-0 z-30 flex-shrink-0 flex h-16 bg-white dark:bg-gray-900 shadow-lg border-b border-gray-200 dark:border-gray-800 backdrop-blur-md bg-opacity-95 dark:bg-opacity-95">
      {/* Mobile menu button */}
      <button
        type="button"
        className="px-4 border-r border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 md:hidden active:bg-gray-100 dark:active:bg-gray-800"
        onClick={() => setIsMobileMenuOpen(true)}
      >
        <Menu className="h-6 w-6" />
      </button>

      <div className="flex-1 px-4 flex justify-between items-center">
        {/* Search - Hidden on mobile, shown on desktop */}
        <div className="hidden md:flex flex-1 max-w-md">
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

        {/* Mobile Logo/Title */}
        <div className="flex-1 md:hidden">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white truncate ml-2">
            Infinity TravelOS
          </h1>
        </div>

        {/* Right side buttons */}
        <div className="flex items-center space-x-1 md:space-x-4">
          {/* Desktop AI Assistant Toggle */}
          <Button 
            onClick={() => setIsAIAssistantOpen(true)}
            className="hidden md:flex bg-primary-500 hover:bg-primary-600 text-white"
          >
            <Bot className="h-4 w-4 mr-2" />
            Infinity AI
          </Button>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notifications - Mobile optimized */}
          <button
            className="text-gray-400 hover:text-gray-500 dark:text-gray-300 dark:hover:text-gray-200 relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-colors"
            onClick={() => setIsNotificationPanelOpen(true)}
          >
            <Bell className="h-5 w-5" />
            <Badge className="absolute top-0 right-0 h-4 w-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center p-0 text-[10px] font-medium">
              3
            </Badge>
          </button>

          {/* Mobile AI Assistant Toggle */}
          <Button
            size="icon"
            onClick={() => setIsAIAssistantOpen(true)}
            className="md:hidden bg-primary-500 hover:bg-primary-600 text-white h-9 w-9 active:bg-primary-700"
          >
            <Bot className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

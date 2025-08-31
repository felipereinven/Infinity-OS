import { useState } from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import MobileBottomNav from "./MobileBottomNav";
import PWAInstallPrompt from "@/components/PWA/PWAInstallPrompt";
import AIAssistant from "@/components/AIAssistant/AIAssistant";
import NotificationPanel from "@/components/Notifications/NotificationPanel";
import SettingsPanel from "@/components/Settings/SettingsPanel";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { useTheme } from "@/components/theme-provider";
import { Moon, Sun, Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSettingsPanelOpen, setIsSettingsPanelOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Initialize session timeout tracking and theme
  useSessionTimeout();
  const { theme, setTheme } = useTheme();
  
  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Desktop Sidebar - Normal behavior */}
      <Sidebar 
        isMobileMenuOpen={isMobileMenuOpen} 
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        setIsSettingsPanelOpen={setIsSettingsPanelOpen}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Desktop TopBar - Hidden on mobile */}
        <div className="hidden md:block">
          <TopBar 
            setIsAIAssistantOpen={setIsAIAssistantOpen}
            setIsNotificationPanelOpen={setIsNotificationPanelOpen}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
          />
        </div>
        
        {/* Mobile TopBar - Native app style */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3 safe-area-padding-top backdrop-blur-md bg-opacity-95 dark:bg-opacity-95">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="relative w-8 h-8 mr-3">
                <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">∞</span>
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-accent-orange rounded-full animate-pulse"></div>
              </div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Infinity TravelOS
              </h1>
            </div>
            <div className="flex items-center space-x-1">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-colors"
                title={theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </button>
              
              {/* Notifications - Mobile */}
              <button
                onClick={() => setIsNotificationPanelOpen(true)}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-colors"
              >
                <Bell className="h-5 w-5" />
                <Badge className="absolute top-0 right-0 h-4 w-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center p-0 text-[10px] font-medium">
                  3
                </Badge>
              </button>
              
              <button
                onClick={() => setIsAIAssistantOpen(true)}
                className="bg-primary-500 hover:bg-primary-600 active:bg-primary-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Infinity AI
              </button>
            </div>
          </div>
        </div>
        
        <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-gray-900 pb-20 md:pb-0 pt-16 md:pt-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation - Only visible on mobile */}
      <MobileBottomNav 
        setIsAIAssistantOpen={setIsAIAssistantOpen}
        setIsNotificationPanelOpen={setIsNotificationPanelOpen}
        setIsSettingsPanelOpen={setIsSettingsPanelOpen}
      />

      <AIAssistant 
        isOpen={isAIAssistantOpen} 
        onClose={() => setIsAIAssistantOpen(false)} 
      />
      
      <NotificationPanel 
        isOpen={isNotificationPanelOpen} 
        onClose={() => setIsNotificationPanelOpen(false)} 
      />
      
      <SettingsPanel 
        isOpen={isSettingsPanelOpen} 
        onClose={() => setIsSettingsPanelOpen(false)} 
      />

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  );
}

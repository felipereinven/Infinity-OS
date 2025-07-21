import { useState } from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import AIAssistant from "@/components/AIAssistant/AIAssistant";
import NotificationPanel from "@/components/Notifications/NotificationPanel";
import SettingsPanel from "@/components/Settings/SettingsPanel";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSettingsPanelOpen, setIsSettingsPanelOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Initialize session timeout tracking
  useSessionTimeout();

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar 
        isMobileMenuOpen={isMobileMenuOpen} 
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        setIsSettingsPanelOpen={setIsSettingsPanelOpen}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar 
          setIsAIAssistantOpen={setIsAIAssistantOpen}
          setIsNotificationPanelOpen={setIsNotificationPanelOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
        />
        
        <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-gray-900">
          {children}
        </main>
      </div>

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
    </div>
  );
}

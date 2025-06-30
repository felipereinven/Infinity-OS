import { useState } from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import AIAssistant from "@/components/AIAssistant/AIAssistant";
import NotificationPanel from "@/components/Notifications/NotificationPanel";

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar 
        isMobileMenuOpen={isMobileMenuOpen} 
        setIsMobileMenuOpen={setIsMobileMenuOpen} 
      />
      
      <div className="md:pl-64 flex flex-col flex-1">
        <TopBar 
          setIsAIAssistantOpen={setIsAIAssistantOpen}
          setIsNotificationPanelOpen={setIsNotificationPanelOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
        />
        
        <main className="flex-1 relative overflow-y-auto focus:outline-none bg-slate-50">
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
    </div>
  );
}

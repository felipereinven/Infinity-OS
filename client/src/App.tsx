import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Globe } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import MainLayout from "@/components/Layout/MainLayout";
import Dashboard from "@/pages/Dashboard";
import Clients from "@/pages/Clients";
import Sales from "@/pages/Sales";
import Payments from "@/pages/Payments";
import Itineraries from "@/pages/Itineraries";
import Reminders from "@/pages/Reminders";
import Documents from "@/pages/Documents";
import Reports from "@/pages/Reports";
import SalesAdvisors from "@/pages/SalesAdvisors";
import AdvisorDetails from "@/pages/AdvisorDetails";
import SystemAdmin from "@/pages/SystemAdmin";
import Admin from "@/pages/Admin";
import Academy from "@/pages/Academy";
import MyCourses from "@/pages/MyCourses";
import Achievements from "@/pages/Achievements";
import CourseDetail from "@/pages/CourseDetail";
import LessonPlayer from "@/pages/LessonPlayer";
import CRM from "@/pages/CRM";
import ChatInbox from "@/pages/ChatInbox";
import Integrations from "@/pages/Integrations";
import LandingPage from "@/pages/LandingPage";
import AuthPage from "@/pages/AuthPage";
import TFAVerificationPage from "@/pages/TFAVerificationPage";
import NotFound from "@/pages/not-found";

// Protected route component that checks authentication
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/user/current"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Globe className="h-8 w-8 animate-spin mx-auto mb-4 text-primary-600" />
          <p className="text-gray-600 dark:text-gray-400">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    // Redirect to auth page if not authenticated
    window.location.href = "/auth";
    return null;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      {/* Landing page as home */}
      <Route path="/" component={LandingPage} />
      
      {/* Authentication */}
      <Route path="/auth" component={AuthPage} />
      <Route path="/login" component={AuthPage} />
      <Route path="/tfa-verify" component={TFAVerificationPage} />
      
      {/* Dashboard and protected routes with layout */}
      <Route path="/dashboard">
        <ProtectedRoute>
          <MainLayout>
            <Dashboard />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/clients">
        <ProtectedRoute>
          <MainLayout>
            <Clients />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/sales">
        <ProtectedRoute>
          <MainLayout>
            <Sales />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/payments">
        <ProtectedRoute>
          <MainLayout>
            <Payments />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/itineraries">
        <ProtectedRoute>
          <MainLayout>
            <Itineraries />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/reminders">
        <ProtectedRoute>
          <MainLayout>
            <Reminders />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/documents">
        <ProtectedRoute>
          <MainLayout>
            <Documents />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/reports">
        <ProtectedRoute>
          <MainLayout>
            <Reports />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/sales-advisors">
        <ProtectedRoute>
          <MainLayout>
            <SalesAdvisors />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/advisor/:id">
        <ProtectedRoute>
          <MainLayout>
            <AdvisorDetails />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/admin">
        <ProtectedRoute>
          <MainLayout>
            <Admin />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/crm">
        <ProtectedRoute>
          <MainLayout>
            <CRM />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/crm/chat-inbox">
        <ProtectedRoute>
          <MainLayout>
            <ChatInbox />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/integrations">
        <ProtectedRoute>
          <MainLayout>
            <Integrations />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      {/* Academy routes - independent layout */}
      <Route path="/academy">
        <ProtectedRoute>
          <Academy />
        </ProtectedRoute>
      </Route>

      <Route path="/academy/my-courses">
        <ProtectedRoute>
          <MyCourses />
        </ProtectedRoute>
      </Route>

      <Route path="/academy/achievements">
        <ProtectedRoute>
          <Achievements />
        </ProtectedRoute>
      </Route>
      
      <Route path="/academy/course/:id">
        <ProtectedRoute>
          <CourseDetail />
        </ProtectedRoute>
      </Route>

      <Route path="/academy/:courseSlug">
        <ProtectedRoute>
          <CourseDetail />
        </ProtectedRoute>
      </Route>
      
      <Route path="/academy/course/:courseId/lesson/:lessonId">
        <ProtectedRoute>
          <LessonPlayer />
        </ProtectedRoute>
      </Route>

      <Route path="/academy/:courseSlug/:lessonSlug">
        <ProtectedRoute>
          <LessonPlayer />
        </ProtectedRoute>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="infinity-travel-theme">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

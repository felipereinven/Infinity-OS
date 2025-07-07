import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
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
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/clients" component={Clients} />
        <Route path="/sales" component={Sales} />
        <Route path="/payments" component={Payments} />
        <Route path="/itineraries" component={Itineraries} />
        <Route path="/reminders" component={Reminders} />
        <Route path="/documents" component={Documents} />
        <Route path="/reports" component={Reports} />
        <Route path="/sales-advisors" component={SalesAdvisors} />
        <Route path="/advisor/:id" component={AdvisorDetails} />
        <Route path="/admin" component={SystemAdmin} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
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

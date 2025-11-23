import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Login from "@/pages/login";
import ClientDashboard from "@/pages/client-dashboard-final";
import ClientAccountPage from "@/pages/client-account-page";
import Admin1Panel from "@/pages/admin1-final";
import Admin2Panel from "@/pages/admin2-final";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/client" component={ClientDashboard} />
      <Route path="/client/:accountName">
        {(params) => <ClientAccountPage accountName={params.accountName} />}
      </Route>
      <Route path="/admin1" component={Admin1Panel} />
      <Route path="/admin2" component={Admin2Panel} />
      <Route component={Login} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

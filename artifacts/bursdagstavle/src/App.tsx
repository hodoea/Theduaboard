import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Landing from "@/pages/landing";
import Onboarding from "@/pages/onboarding";
import Confirmation from "@/pages/confirmation";
import BoardView from "@/pages/board-view";
import Contribute from "@/pages/contribute";
import NotFound from "@/pages/not-found";

function hasHttpStatus(error: unknown): error is { status: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status: unknown }).status === "number"
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: (failureCount, error) => {
        if (hasHttpStatus(error) && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 3;
      },
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/opprett" component={Onboarding} />
      <Route path="/bekreftelse/:slug" component={Confirmation} />
      <Route path="/tavle/:slug" component={BoardView} />
      <Route path="/tavle/:slug/bidra" component={Contribute} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Use exact base from env to handle Replit preview URLs properly
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={base}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

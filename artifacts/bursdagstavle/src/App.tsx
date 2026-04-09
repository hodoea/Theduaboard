import { Switch, Route, Router as WouterRouter, useRoute, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Landing from "@/pages/landing";
import Onboarding from "@/pages/onboarding";
import Confirmation from "@/pages/confirmation";
import BoardView from "@/pages/board-view";
import IntroPage from "@/pages/intro";
import ManageBoard from "@/pages/manage-board";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

function BidraRedirect() {
  const [, params] = useRoute("/tavle/:slug/bidra");
  const [, setLocation] = useLocation();
  useEffect(() => {
    if (params?.slug) setLocation(`/tavle/${params.slug}`);
  }, [params?.slug]);
  return null;
}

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
      <Route path="/intro/:slug" component={IntroPage} />
      <Route path="/tavle/:slug" component={BoardView} />
      <Route path="/tavle/:slug/bidra" component={BidraRedirect} />
      <Route path="/manage/:slug" component={ManageBoard} />
      <Route path="/admin" component={Admin} />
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

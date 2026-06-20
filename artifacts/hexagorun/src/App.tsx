import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { BottomNav } from "@/components/bottom-nav";

import Dashboard from "@/pages/dashboard";
import RunPage from "@/pages/run";
import HistoryPage from "@/pages/history";
import HistoryDetailPage from "@/pages/history-detail";
import HexagonsMapPage from "@/pages/hexagons-map";
import RankingsPage from "@/pages/rankings";
import GoalsPage from "@/pages/goals";
import ProfilePage from "@/pages/profile";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <div className="flex flex-col min-h-[100dvh] bg-background text-foreground">
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/run" component={RunPage} />
        <Route path="/history" component={HistoryPage} />
        <Route path="/history/:id" component={HistoryDetailPage} />
        <Route path="/hexagons" component={HexagonsMapPage} />
        <Route path="/rankings" component={RankingsPage} />
        <Route path="/goals" component={GoalsPage} />
        <Route path="/profile" component={ProfilePage} />
        <Route path="/settings" component={SettingsPage} />
        <Route component={NotFound} />
      </Switch>
      <BottomNav />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

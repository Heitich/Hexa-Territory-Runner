import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { BottomNav } from "@/components/bottom-nav";

import HomeMapPage from "@/pages/home-map";
import ActiveRunPage from "@/pages/active-run";
import RunSummaryPage from "@/pages/run-summary";
import RoutePlannerPage from "@/pages/route-planner";
import FeedPage from "@/pages/feed";
import RankingsPage from "@/pages/rankings";
import ProfilePage from "@/pages/profile";
import SettingsPage from "@/pages/settings";
import HistoryPage from "@/pages/history";
import HistoryDetailPage from "@/pages/history-detail";
import GoalsPage from "@/pages/goals";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30000, retry: 1 },
  },
});

function Router() {
  return (
    <div className="flex flex-col min-h-[100dvh] bg-background text-foreground">
      <Switch>
        <Route path="/"             component={HomeMapPage} />
        <Route path="/run"          component={ActiveRunPage} />
        <Route path="/run/summary"  component={RunSummaryPage} />
        <Route path="/plan"         component={RoutePlannerPage} />
        <Route path="/feed"         component={FeedPage} />
        <Route path="/rankings"     component={RankingsPage} />
        <Route path="/profile"      component={ProfilePage} />
        <Route path="/settings"     component={SettingsPage} />
        <Route path="/history"      component={HistoryPage} />
        <Route path="/history/:id"  component={HistoryDetailPage} />
        <Route path="/goals"        component={GoalsPage} />
        <Route component={NotFound} />
      </Switch>
      <BottomNav />
    </div>
  );
}

export default function App() {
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

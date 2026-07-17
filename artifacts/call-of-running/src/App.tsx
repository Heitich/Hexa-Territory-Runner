import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";

import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Guilds from "@/pages/guilds";
import GuildDetail from "@/pages/guild-detail";
import Wars from "@/pages/wars";
import Seasons from "@/pages/seasons";
import Marketplace from "@/pages/marketplace";
import Achievements from "@/pages/achievements";
import Events from "@/pages/events";
import Social from "@/pages/social";
import Ranking from "@/pages/ranking";
import Profile from "@/pages/profile";
import Notifications from "@/pages/notifications";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/guilds" component={Guilds} />
        <Route path="/guilds/:id" component={GuildDetail} />
        <Route path="/wars" component={Wars} />
        <Route path="/seasons" component={Seasons} />
        <Route path="/marketplace" component={Marketplace} />
        <Route path="/achievements" component={Achievements} />
        <Route path="/events" component={Events} />
        <Route path="/social" component={Social} />
        <Route path="/ranking" component={Ranking} />
        <Route path="/profile/:id" component={Profile} />
        <Route path="/notifications" component={Notifications} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

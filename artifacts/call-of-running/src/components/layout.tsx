import { Link, useLocation } from "wouter";
import { Map, LayoutDashboard, Shield, Swords, Trophy, MoreHorizontal, Bell, Medal, Calendar, ShoppingCart, Award, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: Map, label: "Map" },
    { href: "/dashboard", icon: LayoutDashboard, label: "Stats" },
    { href: "/guilds", icon: Shield, label: "Guilds" },
    { href: "/wars", icon: Swords, label: "Wars" },
    { href: "/ranking", icon: Trophy, label: "Rank" },
  ];

  const moreItems = [
    { href: "/seasons", icon: Calendar, label: "Seasons" },
    { href: "/marketplace", icon: ShoppingCart, label: "Marketplace" },
    { href: "/achievements", icon: Award, label: "Achievements" },
    { href: "/events", icon: Medal, label: "Events" },
    { href: "/social", icon: Users, label: "Social" },
    { href: "/notifications", icon: Bell, label: "Notifications", badge: 3 },
  ];

  return (
    <div className="flex flex-col min-h-[100dvh] bg-background text-foreground">
      <main className="flex-1 pb-[56px] relative">
        {children}
      </main>

      <nav className="fixed bottom-0 w-full h-[56px] bg-card border-t border-border flex items-center justify-around px-2 z-50">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className="flex-1 flex flex-col items-center justify-center gap-1">
              <item.icon className={cn("w-5 h-5", isActive ? "text-primary drop-shadow-[0_0_8px_rgba(0,195,255,0.8)]" : "text-muted-foreground")} />
              <span className={cn("text-[10px] font-medium tracking-wider", isActive ? "text-primary" : "text-muted-foreground")}>
                {item.label}
              </span>
            </Link>
          );
        })}

        <Sheet>
          <SheetTrigger asChild>
            <button className="flex-1 flex flex-col items-center justify-center gap-1 outline-none">
              <div className="relative">
                <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full" />
              </div>
              <span className="text-[10px] font-medium tracking-wider text-muted-foreground">More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[60vh] bg-card border-t border-border rounded-t-xl px-0 py-6">
            <SheetHeader className="px-6 mb-4">
              <SheetTitle className="text-left font-mono uppercase tracking-widest text-muted-foreground text-sm">Command Center</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-3 gap-y-8 px-2">
              {moreItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <SheetTrigger asChild>
                    <button className="w-full flex flex-col items-center justify-center gap-3">
                      <div className="relative w-12 h-12 rounded-full bg-background border border-border flex items-center justify-center">
                        <item.icon className="w-6 h-6 text-foreground" />
                        {item.badge && (
                          <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-mono">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium">{item.label}</span>
                    </button>
                  </SheetTrigger>
                </Link>
              ))}
              <Link href="/profile/1">
                <SheetTrigger asChild>
                  <button className="w-full flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 rounded-full border-2 border-primary overflow-hidden">
                      <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Commander" alt="Profile" className="w-full h-full bg-background" />
                    </div>
                    <span className="text-xs font-medium text-primary">Profile</span>
                  </button>
                </SheetTrigger>
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}

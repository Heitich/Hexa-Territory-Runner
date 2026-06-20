import { Link, useLocation } from "wouter";
import { Home, Play, History, Map as MapIcon, Trophy, User, Target, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const [location] = useLocation();

  // Hide bottom nav on active run page
  if (location === "/run") return null;

  const navItems = [
    { href: "/", icon: Home, label: "Home" },
    { href: "/history", icon: History, label: "History" },
    { href: "/run", icon: Play, label: "Run", primary: true },
    { href: "/hexagons", icon: MapIcon, label: "Map" },
    { href: "/rankings", icon: Trophy, label: "Rank" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-border safe-area-pb">
      <div className="flex items-center justify-around h-16 px-2 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = item.href === "/"
            ? location === "/"
            : location.startsWith(item.href);
          const Icon = item.icon;

          if (item.primary) {
            return (
              <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center w-full h-full -mt-5">
                <div className={cn(
                  "bg-primary text-primary-foreground p-4 rounded-full shadow-lg shadow-primary/30",
                  "flex items-center justify-center transform transition-all active:scale-90"
                )}>
                  <Icon size={26} strokeWidth={2.5} className="ml-0.5" />
                </div>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className="flex flex-col items-center justify-center w-full h-full gap-1 active:opacity-70 transition-opacity"
            >
              <Icon
                size={22}
                className={cn(
                  "transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span className={cn(
                "text-[10px] font-medium transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

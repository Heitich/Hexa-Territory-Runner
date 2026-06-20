import { Link, useLocation } from "wouter";
import { Home, Play, Map, Trophy, User, Activity, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const [location] = useLocation();

  if (location === "/run") return null;

  const items = [
    { href: "/",          icon: Home,       label: "Base"    },
    { href: "/feed",      icon: Activity,   label: "Feed"    },
    { href: "/run",       icon: Play,       label: "Correr", primary: true },
    { href: "/rankings",  icon: Trophy,     label: "Rank"    },
    { href: "/profile",   icon: User,       label: "Perfil"  },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 nav-blur bg-background/80 border-t border-border/50">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-1">
        {items.map((item) => {
          const active = item.href === "/" ? location === "/" : location.startsWith(item.href);
          const Icon = item.icon;

          if (item.primary) {
            return (
              <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center w-full h-full -mt-4">
                <div className={cn(
                  "w-14 h-14 rounded-full flex items-center justify-center",
                  "bg-primary glow-primary transition-all active:scale-90"
                )}>
                  <Icon size={26} strokeWidth={2.5} className="text-primary-foreground ml-0.5" />
                </div>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className="flex flex-col items-center justify-center w-full h-full gap-0.5 active:opacity-70 transition-opacity"
            >
              <Icon
                size={20}
                strokeWidth={active ? 2.5 : 2}
                className={cn("transition-colors", active ? "text-primary" : "text-muted-foreground")}
              />
              <span className={cn(
                "text-[9px] font-display font-bold uppercase tracking-wider transition-colors",
                active ? "text-primary" : "text-muted-foreground"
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

import { useGetNotifications, useMarkNotificationsRead } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Bell, Map, Swords, Users, ShieldAlert, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Notifications() {
  const playerId = 1;
  const { data: notifications, isLoading, refetch } = useGetNotifications({ playerId });
  const markRead = useMarkNotificationsRead();

  const handleMarkAllRead = () => {
    const unreadIds = notifications?.filter(n => !n.isRead).map(n => n.id) || [];
    if (unreadIds.length > 0) {
      markRead.mutate({ playerId, data: { notificationIds: unreadIds } }, {
        onSuccess: () => refetch()
      });
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'hex_captured': return <Map className="w-4 h-4 text-primary" />;
      case 'war_declared': return <Swords className="w-4 h-4 text-destructive" />;
      case 'alliance_proposed': return <Users className="w-4 h-4 text-secondary" />;
      default: return <Bell className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-mono font-bold tracking-tighter text-primary uppercase">Comms</h1>
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Incoming Transmissions</p>
        </div>
        <Button 
          variant="outline" 
          size="icon" 
          onClick={handleMarkAllRead}
          className="border-border rounded-none bg-card hover:bg-sidebar"
        >
          <CheckCheck className="w-4 h-4 text-muted-foreground" />
        </Button>
      </header>

      <div className="space-y-2">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-none" />)
        ) : notifications && notifications.length > 0 ? (
          notifications.map(notification => (
            <div 
              key={notification.id} 
              className={`p-4 border border-border flex gap-4 ${notification.isRead ? 'bg-background opacity-70' : 'bg-card border-l-4 border-l-primary'}`}
            >
              <div className="w-10 h-10 rounded-full bg-sidebar border border-border flex items-center justify-center flex-shrink-0 mt-1">
                {getIcon(notification.type)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <div className={`font-bold text-sm uppercase ${!notification.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {notification.title}
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground uppercase whitespace-nowrap ml-2">
                    {formatDistanceToNow(new Date(notification.createdAt))} ago
                  </div>
                </div>
                <div className={`text-sm ${!notification.isRead ? 'text-muted-foreground' : 'text-muted-foreground/70'}`}>
                  {notification.body}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center p-12 border border-dashed border-border flex flex-col items-center justify-center">
            <Bell className="w-8 h-8 text-muted-foreground mb-3 opacity-50" />
            <div className="text-muted-foreground uppercase tracking-widest font-mono text-sm">Comms silence.</div>
          </div>
        )}
      </div>
    </div>
  );
}

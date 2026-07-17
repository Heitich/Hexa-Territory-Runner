import { useState } from "react";
import { useGetSocialFeed } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Map, Swords, Trophy, Users, Heart } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Social() {
  const [filter, setFilter] = useState<'all' | 'captures' | 'wars' | 'achievements'>('all');
  // Pass correct enum type if needed, but for now we coerce or pass matching string
  const { data: feed, isLoading } = useGetSocialFeed(filter === 'all' ? { limit: 20 } : { type: filter as any, limit: 20 });

  const getIcon = (type: string) => {
    if (type.includes('capture')) return <Map className="w-4 h-4 text-primary" />;
    if (type.includes('war')) return <Swords className="w-4 h-4 text-destructive" />;
    if (type.includes('achievement')) return <Trophy className="w-4 h-4 text-yellow-500" />;
    return <Users className="w-4 h-4 text-secondary" />;
  };

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen flex flex-col">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-secondary uppercase">Global Feed</h1>
        <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Network Activity</p>
      </header>

      {/* Filters */}
      <div className="flex overflow-x-auto gap-2 pb-2 snap-x sticky top-0 bg-background z-10 border-b border-border p-2 -mx-4 px-4">
        {['all', 'captures', 'wars', 'achievements'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f as any)}
            className={`snap-start px-3 py-1.5 text-[10px] font-mono font-bold uppercase border whitespace-nowrap transition-colors ${
              filter === f 
                ? 'bg-secondary/20 text-secondary border-secondary' 
                : 'bg-card text-muted-foreground border-border hover:bg-sidebar'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3 flex-1">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-none" />)
        ) : feed && feed.length > 0 ? (
          feed.map(post => (
            <div key={post.id} className="bg-card border border-border p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-sidebar border border-border flex items-center justify-center flex-shrink-0">
                  {post.playerAvatarUrl ? (
                    <img src={post.playerAvatarUrl} alt="" className="w-full h-full object-cover mix-blend-luminosity" />
                  ) : (
                    <span className="text-xs font-mono text-muted-foreground">{post.playerName.substring(0,2).toUpperCase()}</span>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm truncate">{post.playerName}</span>
                    {post.guildName && (
                      <span className="text-[10px] font-mono text-primary border border-primary/30 px-1 py-0.5">[{post.guildName}]</span>
                    )}
                    <span className="text-[10px] font-mono text-muted-foreground ml-auto whitespace-nowrap">
                      {post.createdAt && !isNaN(new Date(post.createdAt).getTime()) ? formatDistanceToNow(new Date(post.createdAt)) : 'agora'}
                    </span>
                  </div>
                  
                  <div className="text-sm text-foreground/80 my-2">
                    {post.content}
                  </div>
                  
                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-border">
                    <div className="flex items-center gap-1.5 bg-sidebar px-2 py-1 border border-border">
                      {getIcon(post.type)}
                      <span className="text-[10px] font-mono uppercase text-muted-foreground">{post.type.replace('_', ' ')}</span>
                    </div>
                    
                    <button className="flex items-center gap-1.5 text-muted-foreground hover:text-accent transition-colors">
                      <Heart className="w-4 h-4" />
                      <span className="text-[10px] font-mono">{post.likes > 0 ? post.likes : ''}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center p-12 border border-dashed border-border text-muted-foreground uppercase tracking-widest font-mono text-sm">
            Network silence.
          </div>
        )}
      </div>
    </div>
  );
}

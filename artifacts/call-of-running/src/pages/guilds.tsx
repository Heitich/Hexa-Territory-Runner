import { useState } from "react";
import { useListGuilds, useGetTerritorySummary } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Users, Map, ShieldAlert, Plus, Globe } from "lucide-react";
import { Link } from "wouter";

export default function Guilds() {
  const [search, setSearch] = useState("");
  const { data: guilds, isLoading } = useListGuilds({ search });
  const { data: territoryData } = useGetTerritorySummary();

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-mono font-bold tracking-tighter text-primary uppercase">Factions</h1>
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Global Alliances</p>
        </div>
        <Link href="/guilds/create" className="w-10 h-10 rounded-full bg-primary/10 border border-primary text-primary flex items-center justify-center hover:bg-primary/20 transition-colors">
          <Plus className="w-5 h-5" />
        </Link>
      </header>

      {/* Global Intel */}
      {territoryData && (
        <Card className="bg-sidebar border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Globe className="w-4 h-4 text-accent" />
              <span className="text-xs font-mono uppercase text-muted-foreground tracking-widest">Dominance Intel</span>
            </div>
            <div className="flex justify-between items-end">
              <div>
                <div className="text-2xl font-bold">{territoryData.topGuild}</div>
                <div className="text-xs text-muted-foreground uppercase">Leading Faction</div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-primary">{Math.round((territoryData.capturedHexes / territoryData.totalHexes) * 100)}%</div>
                <div className="text-xs text-muted-foreground uppercase">World Claimed</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
        <Input 
          className="pl-10 bg-card border-border h-12 text-base font-mono rounded-none" 
          placeholder="SEARCH FACTION..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Factions List */}
      <div className="space-y-4">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-none" />)
        ) : guilds && guilds.length > 0 ? (
          guilds.map(guild => (
            <Link key={guild.id} href={`/guilds/${guild.id}`} className="block">
              <Card className="bg-card border-border hover:border-primary/50 transition-colors rounded-none relative overflow-hidden group">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary group-hover:w-2 transition-all" />
                <CardContent className="p-4 pl-5">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 bg-sidebar border border-border flex items-center justify-center overflow-hidden">
                      {guild.emblem ? (
                        <img src={guild.emblem} alt={guild.name} className="w-full h-full object-cover mix-blend-luminosity" />
                      ) : (
                        <ShieldAlert className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <div>
                          <div className="text-xs font-mono text-primary font-bold">[{guild.tag}]</div>
                          <div className="font-bold text-lg leading-tight">{guild.name}</div>
                        </div>
                        <div className="text-xs font-mono text-muted-foreground uppercase">{guild.region}</div>
                      </div>
                      
                      <div className="flex gap-4 mt-2">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                          <Users className="w-3.5 h-3.5" />
                          <span>{guild.memberCount}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                          <Map className="w-3.5 h-3.5" />
                          <span>{guild.hexesOwned}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-accent font-mono ml-auto">
                          <span>RANK {guild.rank}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <div className="text-center p-12 border border-dashed border-border text-muted-foreground uppercase tracking-widest font-mono text-sm">
            No factions found.
          </div>
        )}
      </div>
    </div>
  );
}

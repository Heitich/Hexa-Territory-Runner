import { useListMarketItems, useGetPlayerInventory } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Hexagon, Sparkles, Paintbrush, Shirt } from "lucide-react";

export default function Marketplace() {
  const playerId = 1;
  const { data: items, isLoading } = useListMarketItems();
  const { data: inventory } = useGetPlayerInventory(playerId);

  const ownedItemIds = new Set(inventory?.map(i => i.itemId) || []);

  const renderGrid = (category: string) => {
    const filtered = items?.filter(i => category === 'all' || i.category === category);
    
    if (isLoading) {
      return (
        <div className="grid grid-cols-2 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
        </div>
      );
    }

    if (!filtered || filtered.length === 0) {
      return (
        <div className="text-center p-12 border border-dashed border-border text-muted-foreground uppercase tracking-widest font-mono text-sm">
          No inventory available.
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 gap-4">
        {filtered.map(item => {
          const isOwned = ownedItemIds.has(item.id);
          
          return (
            <Card key={item.id} className="bg-card border-border overflow-hidden rounded-none relative group">
              {item.rarity === 'legendary' && <div className="absolute top-0 right-0 w-16 h-16 bg-yellow-500/20 blur-xl z-0" />}
              {item.rarity === 'epic' && <div className="absolute top-0 right-0 w-16 h-16 bg-purple-500/20 blur-xl z-0" />}
              
              <div className="h-32 bg-sidebar flex items-center justify-center border-b border-border relative z-10 p-4">
                {/* Fallback image */}
                <div className="w-16 h-16 border border-dashed border-muted-foreground/50 rounded flex items-center justify-center opacity-50">
                  {item.category === 'skin' ? <Shirt /> : item.category === 'trail' ? <Sparkles /> : <Paintbrush />}
                </div>
                
                {/* Rarity badge */}
                <div className={`absolute top-2 left-2 text-[8px] font-mono uppercase px-1.5 py-0.5 border ${
                  item.rarity === 'legendary' ? 'text-yellow-500 border-yellow-500/50 bg-yellow-500/10' :
                  item.rarity === 'epic' ? 'text-purple-500 border-purple-500/50 bg-purple-500/10' :
                  item.rarity === 'rare' ? 'text-blue-500 border-blue-500/50 bg-blue-500/10' :
                  'text-muted-foreground border-border bg-background'
                }`}>
                  {item.rarity}
                </div>
              </div>
              
              <CardContent className="p-3">
                <div className="font-bold text-sm truncate mb-1">{item.name}</div>
                
                <div className="mt-3">
                  {isOwned ? (
                    <Button variant="secondary" className="w-full text-xs font-mono uppercase h-8 rounded-none bg-muted text-muted-foreground hover:bg-muted cursor-default" disabled>
                      Owned
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full text-xs font-mono uppercase h-8 rounded-none border-primary text-primary hover:bg-primary/10 flex items-center justify-center gap-1">
                      <span>{item.priceCoins}</span> <Hexagon className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-mono font-bold tracking-tighter text-secondary uppercase">Quartermaster</h1>
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Acquire Assets</p>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1 text-primary font-mono font-bold text-lg">
            2,450 <Hexagon className="w-4 h-4 fill-primary/20" />
          </div>
          <div className="text-[10px] text-muted-foreground font-mono uppercase">Balance</div>
        </div>
      </header>

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="w-full overflow-x-auto justify-start rounded-none bg-transparent border-b border-border p-0 h-10 snap-x">
          {['all', 'skin', 'trail', 'badge'].map(cat => (
             <TabsTrigger 
              key={cat} 
              value={cat} 
              className="snap-start rounded-none data-[state=active]:bg-transparent data-[state=active]:text-secondary data-[state=active]:border-b-2 data-[state=active]:border-secondary font-mono uppercase tracking-widest text-xs h-full px-4"
            >
              {cat}
            </TabsTrigger>
          ))}
        </TabsList>
        
        {['all', 'skin', 'trail', 'badge'].map(cat => (
          <TabsContent key={cat} value={cat} className="mt-4 outline-none">
            {renderGrid(cat)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

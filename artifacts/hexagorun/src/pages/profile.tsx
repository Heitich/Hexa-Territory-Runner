import { useState } from "react";
import { useGetProfile, useUpdateProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Edit2, Check, X, TrendingUp, Clock, Hexagon, Award, Zap, Map, Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { formatDistance, formatDuration } from "@/lib/format";
import { getRank, getNextRank, xpProgress, xpToNextRank, RANKS } from "@/lib/game";

export default function ProfilePage() {
  const { data: profile, isLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ display_name: "", bio: "", username: "" });

  const xp = profile?.xp ?? 0;
  const rank = getRank(xp);
  const nextRank = getNextRank(xp);
  const progress = xpProgress(xp);
  const toNext = xpToNextRank(xp);
  const rankIdx = RANKS.findIndex(r => r.name === rank.name);

  function startEdit() {
    setForm({ display_name: profile?.display_name ?? "", bio: profile?.bio ?? "", username: profile?.username ?? "" });
    setEditing(true);
  }

  function saveEdit() {
    updateProfile.mutate({ data: form }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() }); setEditing(false); },
    });
  }

  const stats = [
    { label: "Distância", value: `${formatDistance(profile?.total_distance_km)} km`, icon: TrendingUp, color: "text-primary" },
    { label: "Corridas",  value: String(profile?.total_runs ?? 0),                    icon: Award,       color: "text-blue-400" },
    { label: "Tempo",     value: formatDuration(profile?.total_time_seconds),          icon: Clock,       color: "text-purple-400" },
    { label: "Hexágonos", value: String(profile?.hexagons_captured ?? 0),             icon: Hexagon,     color: "text-primary" },
  ];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-4 flex items-start justify-between">
        <div>
          <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-0.5">Seu</p>
          <h1 className="font-display text-3xl font-black text-foreground">Perfil</h1>
        </div>
        <Link href="/settings">
          <button className="mt-4 w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
            <Settings size={16} />
          </button>
        </Link>
      </div>

      {isLoading ? (
        <div className="px-5 space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
        </div>
      ) : (
        <>
          {/* Profile card */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="px-5 mb-4">
            <div className="game-card rounded-2xl p-5 relative overflow-hidden">
              <div className="corner-decoration corner-tl" />
              <div className="corner-decoration corner-tr" />

              {/* Avatar + info row */}
              <div className="flex items-start gap-4 mb-4">
                <div className="relative flex-shrink-0">
                  <div className="w-16 h-16 rounded-2xl bg-primary/15 border-2 flex items-center justify-center" style={{ borderColor: rank.color }}>
                    <span className="font-display text-2xl font-black text-primary">{(profile?.display_name ?? "U").slice(0, 2).toUpperCase()}</span>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-background flex items-center justify-center border"
                    style={{ borderColor: rank.color }}>
                    <span className="font-display text-[9px] font-black" style={{ color: rank.color }}>{rankIdx + 1}</span>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  {editing ? (
                    <div className="space-y-2">
                      <Input value={form.display_name} onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))} placeholder="Nome" className="h-8 text-sm bg-muted border-border" />
                      <Input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="@username" className="h-8 text-sm bg-muted border-border" />
                      <Textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Bio" rows={2} className="text-sm resize-none bg-muted border-border" />
                      <div className="flex gap-2">
                        <button onClick={saveEdit} disabled={updateProfile.isPending} className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-primary-foreground rounded-lg py-1.5 font-display text-xs uppercase tracking-widest font-bold">
                          <Check size={12} /> Salvar
                        </button>
                        <button onClick={() => setEditing(false)} className="flex-1 flex items-center justify-center gap-1.5 bg-muted border border-border text-foreground rounded-lg py-1.5 font-display text-xs uppercase tracking-widest font-bold">
                          <X size={12} /> Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <p className="font-display font-black text-lg text-foreground leading-tight">{profile?.display_name}</p>
                        <button onClick={startEdit} className="p-1.5 rounded-lg bg-muted text-muted-foreground">
                          <Edit2 size={13} />
                        </button>
                      </div>
                      <p className="font-display text-xs text-muted-foreground">@{profile?.username}</p>
                      <div className="rank-badge mt-2" style={{ color: rank.color, borderColor: `${rank.color}40`, background: `${rank.color}15` }}>
                        <Zap size={8} />
                        {rank.name}
                      </div>
                      {profile?.bio && <p className="text-sm text-foreground/70 mt-2 leading-snug font-sans">{profile.bio}</p>}
                    </>
                  )}
                </div>
              </div>

              {/* XP bar */}
              {!editing && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Zap size={12} className="text-accent" />
                      <span className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">XP — {xp.toLocaleString()}</span>
                    </div>
                    {nextRank ? (
                      <span className="font-display text-[10px] text-muted-foreground">{toNext.toLocaleString()} para {nextRank.name}</span>
                    ) : (
                      <span className="font-display text-[10px] text-accent font-bold">MAX</span>
                    )}
                  </div>
                  <div className="xp-bar h-2">
                    <motion.div
                      className="xp-bar-fill"
                      initial={{ width: "0%" }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Rank progression */}
          <div className="px-5 mb-4">
            <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Progressão de rank</p>
            <div className="flex gap-1">
              {RANKS.map((r, i) => (
                <div key={r.name} className="flex-1 text-center">
                  <div className={`h-1 rounded-full mb-1 ${i <= rankIdx ? "bg-primary" : "bg-muted"}`} />
                  {i === rankIdx && (
                    <span className="font-display text-[7px] text-primary font-bold block truncate">{r.name}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="px-5 grid grid-cols-2 gap-3">
            {stats.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }}
                  className="game-card rounded-2xl p-4 relative">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon size={13} className={s.color} />
                    <span className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">{s.label}</span>
                  </div>
                  <p className="font-display text-2xl font-black text-foreground">{s.value}</p>
                </motion.div>
              );
            })}
          </div>

          {/* Quick links */}
          <div className="px-5 mt-4 grid grid-cols-2 gap-3">
            <Link href="/plan">
              <button className="w-full flex items-center justify-center gap-2 bg-primary/10 border border-primary/30 text-primary rounded-2xl py-3 font-display text-xs uppercase tracking-widest font-bold">
                <Map size={14} /> Planejar Rota
              </button>
            </Link>
            <Link href="/history">
              <button className="w-full flex items-center justify-center gap-2 bg-muted border border-border text-muted-foreground rounded-2xl py-3 font-display text-xs uppercase tracking-widest font-bold">
                <Clock size={14} /> Histórico
              </button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

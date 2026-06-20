import { useState } from "react";
import { useGetProfile, useUpdateProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Edit2, Check, X, TrendingUp, Clock, Hexagon, Award } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistance, formatDuration } from "@/lib/format";
import { motion } from "framer-motion";

export default function ProfilePage() {
  const { data: profile, isLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ display_name: "", bio: "", username: "" });

  function startEdit() {
    setForm({
      display_name: profile?.display_name ?? "",
      bio: profile?.bio ?? "",
      username: profile?.username ?? "",
    });
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
  }

  function saveEdit() {
    updateProfile.mutate(
      { data: { display_name: form.display_name, bio: form.bio, username: form.username } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
          setEditing(false);
        },
      }
    );
  }

  const level = profile?.level ?? 1;
  const levelProgress = ((profile?.total_distance_km ?? 0) % 50) / 50 * 100;

  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <div className="px-5 pt-12 pb-6">
        <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">Your</p>
        <h1 className="text-3xl font-black text-foreground mt-1">Profile</h1>
      </div>

      {isLoading ? (
        <div className="px-5 space-y-4">
          <Skeleton className="h-32 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        </div>
      ) : (
        <>
          {/* Profile Card */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="px-5 mb-4">
            <Card className="rounded-2xl border-border/50 bg-card">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-2xl font-black text-primary">
                      {(profile?.display_name ?? "U").slice(0, 2).toUpperCase()}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    {editing ? (
                      <div className="space-y-2">
                        <Input
                          data-testid="input-display-name"
                          value={form.display_name}
                          onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))}
                          placeholder="Display name"
                          className="h-8 text-sm"
                        />
                        <Input
                          data-testid="input-username"
                          value={form.username}
                          onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                          placeholder="Username"
                          className="h-8 text-sm"
                        />
                        <Textarea
                          data-testid="input-bio"
                          value={form.bio}
                          onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                          placeholder="Bio"
                          rows={2}
                          className="text-sm resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            data-testid="button-save-profile"
                            onClick={saveEdit}
                            disabled={updateProfile.isPending}
                            className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-primary-foreground rounded-lg py-1.5 text-sm font-semibold"
                          >
                            <Check size={14} />
                            Save
                          </button>
                          <button onClick={cancelEdit} className="flex-1 flex items-center justify-center gap-1.5 bg-muted text-foreground rounded-lg py-1.5 text-sm font-semibold">
                            <X size={14} />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <p className="font-black text-foreground text-lg leading-tight" data-testid="text-display-name">
                            {profile?.display_name}
                          </p>
                          <button data-testid="button-edit-profile" onClick={startEdit} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground transition-colors">
                            <Edit2 size={16} />
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">@{profile?.username}</p>
                        {profile?.bio && <p className="text-sm text-foreground/80 mt-2 leading-snug">{profile.bio}</p>}
                      </>
                    )}
                  </div>
                </div>

                {/* Level */}
                {!editing && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Award size={14} className="text-primary" />
                        <span className="text-xs font-semibold text-foreground">Level {level}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{Math.round(levelProgress)}% to next</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${levelProgress}%` }} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Stats Grid */}
          <div className="px-5 grid grid-cols-2 gap-3">
            {[
              { label: "Total km", value: formatDistance(profile?.total_distance_km), sub: "kilometers", icon: TrendingUp, color: "text-primary" },
              { label: "Total runs", value: String(profile?.total_runs ?? 0), sub: "completed", icon: Award, color: "text-blue-500" },
              { label: "Total time", value: formatDuration(profile?.total_time_seconds), sub: "on the road", icon: Clock, color: "text-purple-500" },
              { label: "Hexagons", value: String(profile?.hexagons_captured ?? 0), sub: "territory owned", icon: Hexagon, color: "text-primary" },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <motion.div key={stat.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
                  <Card className="rounded-2xl border-border/50 bg-card">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon size={14} className={stat.color} />
                        <span className="text-xs text-muted-foreground uppercase tracking-wide">{stat.label}</span>
                      </div>
                      <p className="text-2xl font-black text-foreground">{stat.value}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{stat.sub}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

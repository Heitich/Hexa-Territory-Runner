import { useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { Moon, Sun, Volume2, Bell, Hexagon, ChevronRight, Zap } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { motion } from "framer-motion";
import { getRank } from "@/lib/game";
import { useGetProfile } from "@workspace/api-client-react";

const STORAGE_KEY = "hexagorun-settings";
function loadSettings() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"); } catch { return {}; } }
function saveSettings(s: Record<string, unknown>) { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }
function update(key: string, value: unknown) { saveSettings({ ...loadSettings(), [key]: value }); }

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { data: profile } = useGetProfile();
  const saved = loadSettings();
  const [voiceEnabled, setVoiceEnabled] = useState(saved.voiceEnabled ?? true);
  const [volume, setVolume] = useState<number[]>([saved.voiceVolume ?? 80]);
  const [interval, setInterval] = useState(saved.voiceInterval ?? "1");
  const [notifs, setNotifs] = useState(saved.notifications ?? true);

  const rank = getRank(profile?.xp ?? 0);

  function testVoice() {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance("Teste de voz. Um quilômetro conquistado!");
    u.lang = "pt-BR"; u.volume = volume[0] / 100;
    window.speechSynthesis.speak(u);
  }

  const sections = [
    {
      title: "Aparência",
      items: (
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            {theme === "dark" ? <Moon size={18} className="text-primary" /> : <Sun size={18} className="text-accent" />}
            <div>
              <p className="font-display font-bold text-sm text-foreground">Tema</p>
              <p className="font-display text-xs text-muted-foreground capitalize">{theme === "dark" ? "Dark" : "Light"} mode</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            {(["dark", "light"] as const).map(t => (
              <button key={t} onClick={() => setTheme(t)}
                className={`px-3 py-1.5 rounded-lg font-display text-[10px] uppercase tracking-widest font-bold transition-all ${
                  theme === t ? "bg-primary text-primary-foreground glow-primary-sm" : "bg-muted text-muted-foreground border border-border"
                }`}>
                {t === "dark" ? "Dark" : "Light"}
              </button>
            ))}
          </div>
        </div>
      ),
    },
    {
      title: "Voz em corrida",
      items: (
        <div className="space-y-0">
          <div className="flex items-center justify-between p-4 border-b border-border/50">
            <div className="flex items-center gap-3">
              <Volume2 size={18} className="text-primary" />
              <div>
                <p className="font-display font-bold text-sm text-foreground">Anúncios de voz</p>
                <p className="font-display text-xs text-muted-foreground">Distância, pace e motivação</p>
              </div>
            </div>
            <Switch checked={voiceEnabled} onCheckedChange={v => { setVoiceEnabled(v); update("voiceEnabled", v); }} />
          </div>

          {voiceEnabled && (
            <>
              <div className="p-4 border-b border-border/50">
                <div className="flex justify-between mb-2">
                  <Label className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">Volume</Label>
                  <span className="font-display text-xs font-bold text-primary">{volume[0]}%</span>
                </div>
                <Slider value={volume} onValueChange={v => { setVolume(v); update("voiceVolume", v[0]); }} min={0} max={100} step={5} className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary" />
              </div>

              <div className="p-4 border-b border-border/50">
                <Label className="font-display text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">Intervalo</Label>
                <Select value={interval} onValueChange={v => { setInterval(v); update("voiceInterval", v); }}>
                  <SelectTrigger className="bg-muted border-border font-display text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["0.5", "1", "2", "5"].map(v => (
                      <SelectItem key={v} value={v} className="font-display text-sm">A cada {v} km</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="p-4">
                <button onClick={testVoice} className="w-full py-2.5 rounded-xl border border-primary/30 bg-primary/10 font-display text-xs uppercase tracking-widest font-bold text-primary">
                  Testar Voz
                </button>
              </div>
            </>
          )}
        </div>
      ),
    },
    {
      title: "Notificações",
      items: (
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Bell size={18} className="text-primary" />
            <div>
              <p className="font-display font-bold text-sm text-foreground">Push</p>
              <p className="font-display text-xs text-muted-foreground">Invasões e metas</p>
            </div>
          </div>
          <Switch checked={notifs} onCheckedChange={v => { setNotifs(v); update("notifications", v); }} />
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-6">
        <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-0.5">App</p>
        <h1 className="font-display text-3xl font-black text-foreground">Configurações</h1>
      </div>

      {/* Profile summary */}
      {profile && (
        <div className="px-5 mb-6">
          <div className="game-card rounded-2xl p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center font-display font-black text-lg text-primary">
              {profile.display_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="font-display font-bold text-sm text-foreground">{profile.display_name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Zap size={10} className="text-accent" />
                <span className="font-display text-xs text-accent font-bold">{profile.xp?.toLocaleString() ?? 0} XP</span>
                <span className="font-display text-[10px] text-muted-foreground">— {rank.name}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="px-5 space-y-4">
        {sections.map((sec, i) => (
          <motion.div key={sec.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-2 px-1">{sec.title}</p>
            <div className="game-card rounded-2xl overflow-hidden">{sec.items}</div>
          </motion.div>
        ))}

        {/* About */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-2 px-1">Sobre</p>
          <div className="game-card rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Hexagon size={20} className="text-primary" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-foreground">HexaGoRun</p>
              <p className="font-display text-[10px] text-muted-foreground">v2.0 — Territory Conquest</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

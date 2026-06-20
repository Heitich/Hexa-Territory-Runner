import { useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { Moon, Sun, Volume2, Bell, Hexagon, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { motion } from "framer-motion";

const STORAGE_KEY = "hexagorun-settings";

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveSettings(s: Record<string, unknown>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const saved = loadSettings();

  const [voiceEnabled, setVoiceEnabled] = useState(saved.voiceEnabled ?? true);
  const [voiceVolume, setVoiceVolume] = useState<number[]>([saved.voiceVolume ?? 80]);
  const [voiceInterval, setVoiceInterval] = useState(saved.voiceInterval ?? "1");
  const [notifications, setNotifications] = useState(saved.notifications ?? true);

  function update(key: string, value: unknown) {
    const next = { ...loadSettings(), [key]: value };
    saveSettings(next);
  }

  function handleVoiceToggle(checked: boolean) {
    setVoiceEnabled(checked);
    update("voiceEnabled", checked);
  }

  function handleVolumeChange(val: number[]) {
    setVoiceVolume(val);
    update("voiceVolume", val[0]);
  }

  function handleIntervalChange(val: string) {
    setVoiceInterval(val);
    update("voiceInterval", val);
  }

  function handleNotificationsToggle(checked: boolean) {
    setNotifications(checked);
    update("notifications", checked);
  }

  function testVoice() {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance("Teste de voz. Um quilometro. Ritmo cinco minutos. Continue assim!");
    utter.lang = "pt-BR";
    utter.volume = voiceVolume[0] / 100;
    window.speechSynthesis.speak(utter);
  }

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-6">
        <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">App</p>
        <h1 className="text-3xl font-black text-foreground mt-1">Settings</h1>
      </div>

      <div className="px-5 space-y-4">
        {/* Appearance */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 px-1">Appearance</h2>
          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {theme === "dark" ? <Moon size={18} className="text-primary" /> : <Sun size={18} className="text-yellow-500" />}
                  <div>
                    <p className="font-semibold text-foreground text-sm">Theme</p>
                    <p className="text-xs text-muted-foreground capitalize">{theme} mode</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    data-testid="button-theme-light"
                    onClick={() => setTheme("light")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${theme === "light" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                  >
                    Light
                  </button>
                  <button
                    data-testid="button-theme-dark"
                    onClick={() => setTheme("dark")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${theme === "dark" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                  >
                    Dark
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Voice Feedback */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 px-1">Voice Feedback</h2>
          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Volume2 size={18} className="text-primary" />
                  <div>
                    <p className="font-semibold text-foreground text-sm">Voice announcements</p>
                    <p className="text-xs text-muted-foreground">Distance, pace & motivational messages</p>
                  </div>
                </div>
                <Switch
                  data-testid="switch-voice"
                  checked={voiceEnabled}
                  onCheckedChange={handleVoiceToggle}
                />
              </div>

              {voiceEnabled && (
                <>
                  <div>
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide flex items-center justify-between">
                      Volume
                      <span className="font-semibold text-foreground">{voiceVolume[0]}%</span>
                    </Label>
                    <Slider
                      data-testid="slider-voice-volume"
                      value={voiceVolume}
                      onValueChange={handleVolumeChange}
                      min={0}
                      max={100}
                      step={5}
                      className="mt-2"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">Announcement interval</Label>
                    <Select value={voiceInterval} onValueChange={handleIntervalChange}>
                      <SelectTrigger className="mt-1" data-testid="select-voice-interval">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0.5">Every 0.5 km</SelectItem>
                        <SelectItem value="1">Every 1 km</SelectItem>
                        <SelectItem value="2">Every 2 km</SelectItem>
                        <SelectItem value="5">Every 5 km</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <button
                    data-testid="button-test-voice"
                    onClick={testVoice}
                    className="w-full py-2.5 rounded-xl border border-border text-sm font-semibold text-foreground active:opacity-70 transition-opacity"
                  >
                    Test Voice
                  </button>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 px-1">Notifications</h2>
          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell size={18} className="text-primary" />
                  <div>
                    <p className="font-semibold text-foreground text-sm">Push notifications</p>
                    <p className="text-xs text-muted-foreground">Goal progress & achievements</p>
                  </div>
                </div>
                <Switch data-testid="switch-notifications" checked={notifications} onCheckedChange={handleNotificationsToggle} />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* About */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 px-1">About</h2>
          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Hexagon size={20} className="text-primary" />
                </div>
                <div>
                  <p className="font-bold text-foreground">HexaGoRun</p>
                  <p className="text-xs text-muted-foreground">v1.0.0 — Territory conquest through running</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

// ── XP & Rank System ──────────────────────────────────────────────────────────

export const RANKS = [
  { name: "Iniciante",   minXp: 0,     color: "hsl(220 15% 55%)",  glow: "" },
  { name: "Explorador",  minXp: 500,   color: "hsl(120 60% 45%)",  glow: "text-shadow: 0 0 8px hsl(120 60% 45% / 0.7)" },
  { name: "Corredor",    minXp: 1500,  color: "hsl(182 100% 40%)", glow: "text-glow" },
  { name: "Velocista",   minXp: 3000,  color: "hsl(182 100% 50%)", glow: "text-glow" },
  { name: "Conquistador",minXp: 5000,  color: "hsl(45 100% 52%)",  glow: "text-glow-gold" },
  { name: "Guardião",    minXp: 8000,  color: "hsl(45 100% 62%)",  glow: "text-glow-gold" },
  { name: "Líder",       minXp: 12000, color: "hsl(280 80% 65%)",  glow: "" },
  { name: "Campeão",     minXp: 18000, color: "hsl(350 95% 55%)",  glow: "text-glow-red" },
  { name: "Lenda",       minXp: 25000, color: "hsl(350 95% 65%)",  glow: "text-glow-red" },
  { name: "Imperador",   minXp: 35000, color: "hsl(45 100% 60%)",  glow: "text-glow-gold" },
] as const;

export type RankName = (typeof RANKS)[number]["name"];

export function getRank(xp: number) {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].minXp) return RANKS[i];
  }
  return RANKS[0];
}

export function getNextRank(xp: number) {
  const cur = getRank(xp);
  const idx = RANKS.findIndex(r => r.name === cur.name);
  return RANKS[idx + 1] ?? null;
}

export function xpProgress(xp: number): number {
  const cur = getRank(xp);
  const next = getNextRank(xp);
  if (!next) return 100;
  const span = next.minXp - cur.minXp;
  const earned = xp - cur.minXp;
  return Math.min(100, (earned / span) * 100);
}

export function xpToNextRank(xp: number): number {
  const next = getNextRank(xp);
  if (!next) return 0;
  return next.minXp - xp;
}

// ── XP awards ────────────────────────────────────────────────────────────────
export const XP_HEX_CAPTURE = 25;
export const XP_PER_KM = 50;
export const XP_RUN_COMPLETE = 100;
export const XP_GOAL_COMPLETE = 200;
export const XP_DEFEND = 75;

// ── Hex ownership states ──────────────────────────────────────────────────────
export type HexState = "own" | "rival" | "contested" | "neutral";

export const HEX_COLORS: Record<HexState, { fill: string; stroke: string; fillOpacity: number }> = {
  own:       { fill: "hsl(182, 100%, 40%)",  stroke: "hsl(182, 100%, 60%)",  fillOpacity: 0.45 },
  rival:     { fill: "hsl(350, 95%, 55%)",   stroke: "hsl(350, 95%, 70%)",   fillOpacity: 0.42 },
  contested: { fill: "hsl(45, 100%, 52%)",   stroke: "hsl(45, 100%, 70%)",   fillOpacity: 0.42 },
  neutral:   { fill: "hsl(228, 20%, 22%)",   stroke: "hsl(228, 20%, 35%)",   fillOpacity: 0.35 },
};

export const HEX_STATE_LABELS: Record<HexState, string> = {
  own: "Seu território",
  rival: "Território rival",
  contested: "Contestado",
  neutral: "Neutro",
};

// ── Route modes ───────────────────────────────────────────────────────────────
export const ROUTE_MODES = [
  { id: "conquer", label: "Conquistar", desc: "Capture o máximo de hexágonos", xpBonus: 1.5, color: "hsl(182 100% 40%)" },
  { id: "defend",  label: "Defender",   desc: "Proteja seu território",         xpBonus: 1.2, color: "hsl(45 100% 52%)" },
  { id: "explore", label: "Explorar",   desc: "Descubra novos territórios",      xpBonus: 1.0, color: "hsl(270 80% 60%)" },
] as const;

export type RouteMode = (typeof ROUTE_MODES)[number]["id"];

// ── Urussanga, SC base coordinates ───────────────────────────────────────────
export const BASE_LAT = -28.5211;
export const BASE_LNG = -49.3201;

// Activity event types
export const ACTIVITY_ICONS: Record<string, string> = {
  conquest:      "⬡",
  defense:       "🛡",
  invasion:      "⚔",
  level_up:      "⬆",
  goal_complete: "✓",
  run_complete:  "◉",
};

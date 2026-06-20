const RANKS = [
  { name: "Iniciante",    minXp: 0     },
  { name: "Explorador",   minXp: 500   },
  { name: "Corredor",     minXp: 1500  },
  { name: "Velocista",    minXp: 3000  },
  { name: "Conquistador", minXp: 5000  },
  { name: "Guardião",     minXp: 8000  },
  { name: "Líder",        minXp: 12000 },
  { name: "Campeão",      minXp: 18000 },
  { name: "Lenda",        minXp: 25000 },
  { name: "Imperador",    minXp: 35000 },
] as const;

export function getRank(xp: number): string {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].minXp) return RANKS[i].name;
  }
  return "Iniciante";
}

export const XP_PER_KM = 50;
export const XP_HEX_CAPTURE = 25;
export const XP_RUN_COMPLETE = 100;

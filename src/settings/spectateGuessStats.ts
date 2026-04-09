export type SpectateGuessStats = {
  total: number;
  hit: number;
};

const KEY = "gogogo-spectate-guess-stats-v1";

export function loadSpectateGuessStats(): SpectateGuessStats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { total: 0, hit: 0 };
    const parsed = JSON.parse(raw) as Partial<SpectateGuessStats>;
    return {
      total: Math.max(0, Math.floor(Number(parsed.total) || 0)),
      hit: Math.max(0, Math.floor(Number(parsed.hit) || 0)),
    };
  } catch {
    return { total: 0, hit: 0 };
  }
}

export function saveSpectateGuessStats(stats: SpectateGuessStats): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* ignore */
  }
}

export function clearSpectateGuessStats(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}


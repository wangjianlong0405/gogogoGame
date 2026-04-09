import type { MatchGrowthSummary } from "./matchGrowth";

export type MatchGrowthHistoryItem = MatchGrowthSummary & {
  ts: number;
};

const KEY = "gogogo-match-growth-history-v1";
const MAX_ITEMS = 10;

export function loadMatchGrowthHistory(): MatchGrowthHistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is MatchGrowthHistoryItem => {
        return (
          !!x &&
          typeof x === "object" &&
          typeof (x as { ts?: unknown }).ts === "number" &&
          typeof (x as { scope?: unknown }).scope === "string" &&
          typeof (x as { result?: unknown }).result === "string" &&
          typeof (x as { delta?: unknown }).delta === "number" &&
          typeof (x as { rankBefore?: unknown }).rankBefore === "string" &&
          typeof (x as { rankAfter?: unknown }).rankAfter === "string" &&
          typeof (x as { pointsAfter?: unknown }).pointsAfter === "number" &&
          typeof (x as { suggestion?: unknown }).suggestion === "string"
        );
      })
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

function save(items: MatchGrowthHistoryItem[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    /* ignore */
  }
}

export function appendMatchGrowthHistory(summary: MatchGrowthSummary): MatchGrowthHistoryItem[] {
  const cur = loadMatchGrowthHistory();
  const next: MatchGrowthHistoryItem[] = [{ ...summary, ts: Date.now() }, ...cur].slice(
    0,
    MAX_ITEMS
  );
  save(next);
  return next;
}

export function clearMatchGrowthHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}


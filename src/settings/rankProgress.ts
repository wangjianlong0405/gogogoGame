import { BLACK, WHITE, type Color } from "../go/types";
import type { GameWinner } from "../go/GameSession";

const KEY = "gogogo-rank-progress-v1";

export type RankBand = {
  name: string;
  min: number;
};

export type RankProgress = {
  points: number;
  wins: number;
  draws: number;
  losses: number;
};

export type RankResult = "win" | "draw" | "loss";

const WIN_POINTS = 15;
const DRAW_POINTS = 5;
const LOSS_POINTS = -8;

const RANK_BANDS: RankBand[] = [
  { name: "启蒙1段", min: 0 },
  { name: "启蒙2段", min: 100 },
  { name: "入门1段", min: 220 },
  { name: "入门2段", min: 380 },
  { name: "入门3段", min: 600 },
];

function read(): RankProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { points: 0, wins: 0, draws: 0, losses: 0 };
    const parsed = JSON.parse(raw) as Partial<RankProgress>;
    return {
      points: Math.max(0, Math.floor(Number(parsed.points) || 0)),
      wins: Math.max(0, Math.floor(Number(parsed.wins) || 0)),
      draws: Math.max(0, Math.floor(Number(parsed.draws) || 0)),
      losses: Math.max(0, Math.floor(Number(parsed.losses) || 0)),
    };
  } catch {
    return { points: 0, wins: 0, draws: 0, losses: 0 };
  }
}

function write(v: RankProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

export function getRankProgress(): RankProgress {
  return read();
}

export function clearRankProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function currentRankName(points: number): string {
  let name = RANK_BANDS[0]!.name;
  for (const b of RANK_BANDS) {
    if (points >= b.min) name = b.name;
  }
  return name;
}

export function nextRank(points: number): RankBand | null {
  for (const b of RANK_BANDS) {
    if (b.min > points) return b;
  }
  return null;
}

export function winnerToResult(
  winner: GameWinner | null,
  myColor: Color
): RankResult | null {
  if (!winner) return null;
  if (winner === "draw") return "draw";
  if (winner === myColor) return "win";
  if (winner === BLACK || winner === WHITE) return "loss";
  return null;
}

export function applyRankResult(result: RankResult): {
  progress: RankProgress;
  delta: number;
} {
  const p = read();
  let delta = 0;
  if (result === "win") {
    p.wins += 1;
    delta = WIN_POINTS;
  } else if (result === "draw") {
    p.draws += 1;
    delta = DRAW_POINTS;
  } else {
    p.losses += 1;
    delta = LOSS_POINTS;
  }
  p.points = Math.max(0, p.points + delta);
  write(p);
  return { progress: p, delta };
}


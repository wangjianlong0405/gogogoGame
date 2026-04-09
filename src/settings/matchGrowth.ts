import type { RankResult } from "./rankProgress";

export type MatchGrowthSummary = {
  scope: "local" | "online";
  result: RankResult;
  delta: number;
  rankBefore: string;
  rankAfter: string;
  pointsAfter: number;
  suggestion: string;
};

export function suggestionForResult(result: RankResult): string {
  if (result === "win") return "状态不错，下一局试试减少无效停一手。";
  if (result === "draw") return "和棋很稳，建议下一局主动制造提子机会。";
  return "先复盘最后5手，再从薄弱题包开练会更快提升。";
}


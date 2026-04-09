import { getAnalyticsQueue } from "../analytics/events";

export type WeeklyReport = {
  rangeLabel: string;
  activeDays: number;
  practiceClears: number;
  practiceHints: number;
  matches: number;
  spectates: number;
  shares: number;
  suggestion: string;
};

function dayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function rangeLabelOf(start: number, end: number): string {
  const s = new Date(start);
  const e = new Date(end);
  const sText = `${s.getMonth() + 1}/${s.getDate()}`;
  const eText = `${e.getMonth() + 1}/${e.getDate()}`;
  return `${sText} - ${eText}`;
}

function pickSuggestion(input: {
  practiceClears: number;
  practiceHints: number;
  matches: number;
  spectates: number;
  activeDays: number;
}): string {
  if (input.activeDays <= 2) {
    return "本周活跃天数偏少，建议每天 10 分钟完成 1 个小任务。";
  }
  if (input.practiceClears < 4) {
    return "练习关完成偏少，建议先做“继续练习”里的推荐关卡。";
  }
  if (input.practiceHints >= Math.max(3, input.practiceClears)) {
    return "提示使用偏多，建议先重复前 3 关，减少提示次数。";
  }
  if (input.matches < 3) {
    return "实战局数偏少，建议每周至少完成 3 局人机或在线对局。";
  }
  if (input.spectates === 0) {
    return "可以多观战学习别人的落子思路，再回到练习更容易提分。";
  }
  return "本周节奏很好，建议下周把目标提升到“少提示 + 更少步数”。";
}

export function getWeeklyReport(now = Date.now()): WeeklyReport {
  const end = now;
  const start = now - 7 * 24 * 60 * 60 * 1000;
  const events = getAnalyticsQueue().filter((e) => e.ts >= start && e.ts <= end);

  const active = new Set<string>();
  let practiceClears = 0;
  let practiceHints = 0;
  let matches = 0;
  let spectates = 0;
  let shares = 0;

  for (const e of events) {
    active.add(dayKey(e.ts));
    if (e.event === "practice_clear") practiceClears += 1;
    if (e.event === "practice_hint_click") practiceHints += 1;
    if (e.event === "match_finish") matches += 1;
    if (e.event === "spectate_stay_30s") spectates += 1;
    if (e.event === "share_click" || e.event === "share_copy_success") shares += 1;
  }

  return {
    rangeLabel: rangeLabelOf(start, end),
    activeDays: active.size,
    practiceClears,
    practiceHints,
    matches,
    spectates,
    shares,
    suggestion: pickSuggestion({
      practiceClears,
      practiceHints,
      matches,
      spectates,
      activeDays: active.size,
    }),
  };
}


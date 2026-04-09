import { PRACTICE_LEVELS } from "../data/practiceLevels";
import { WIN_CAPTURE_COUNT } from "../go/GameSession";
import { PreferenceRow } from "./PreferenceRow";
import { DailyTasksCard } from "./DailyTasksCard";
import { AnalyticsDebugPanel } from "./AnalyticsDebugPanel";
import { RankProgressCard } from "./RankProgressCard";
import { WeeklyReportCard } from "./WeeklyReportCard";
import { levelsByPack } from "../settings/practicePacks";
import { MatchGrowthHistoryCard } from "./MatchGrowthHistoryCard";
import {
  countClearedInList,
  firstUnclearedPracticeIndex,
  isPracticeCleared,
} from "../settings/progress";
import type { DailyTaskId, DailyTasksSnapshot } from "../settings/dailyTasks";
import type { RankProgress } from "../settings/rankProgress";
import type { WeeklyReport } from "../settings/weeklyReport";
import type { MatchGrowthHistoryItem } from "../settings/matchGrowthHistory";

type Props = {
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  onFree: () => void;
  onAiGentle: () => void;
  onAiNormal: () => void;
  onOnline: () => void;
  onSpectate: () => void;
  onContinuePractice: () => void;
  onPracticeLevel: (index: number) => void;
  onClearLevel: (id: string) => void;
  onClearProgress: () => void;
  dailyTasks: DailyTasksSnapshot;
  highlightedDailyTaskId: DailyTaskId | null;
  celebrateDailyAllDone: boolean;
  practiceStars: Record<string, 1 | 2 | 3>;
  rankProgress: RankProgress;
  weeklyReport: WeeklyReport;
  matchGrowthHistory: MatchGrowthHistoryItem[];
  onClearMatchGrowthHistory: () => void;
  onExportFullReview: () => void;
  onExportFullReviewMarkdown: () => void;
  showAnalyticsDebug: boolean;
};

export function HomeView({
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  onFree,
  onAiGentle,
  onAiNormal,
  onOnline,
  onSpectate,
  onContinuePractice,
  onPracticeLevel,
  onClearLevel,
  onClearProgress,
  dailyTasks,
  highlightedDailyTaskId,
  celebrateDailyAllDone,
  practiceStars,
  rankProgress,
  weeklyReport,
  matchGrowthHistory,
  onClearMatchGrowthHistory,
  onExportFullReview,
  onExportFullReviewMarkdown,
  showAnalyticsDebug,
}: Props) {
  const levelIds = PRACTICE_LEVELS.map((l) => l.id);
  const clearedN = countClearedInList(levelIds);
  const totalN = PRACTICE_LEVELS.length;
  const nextIdx = firstUnclearedPracticeIndex(PRACTICE_LEVELS);
  const nextLevel = PRACTICE_LEVELS[nextIdx]!;
  const nextHint =
    clearedN < totalN ? `推荐下一关：${nextLevel.title}` : "已全部通关，可从任意关再玩";
  const levelIndexById = new Map(PRACTICE_LEVELS.map((l, i) => [l.id, i] as const));
  const packedLevels = levelsByPack(PRACTICE_LEVELS);
  const rankedPackedLevels = packedLevels
    .map(({ pack, levels }) => {
      const doneCount = levels.filter((l) => isPracticeCleared(l.id)).length;
      const starList = levels
        .map((l) => practiceStars[l.id] ?? 0)
        .filter((n): n is 1 | 2 | 3 => n > 0);
      const avgStars = starList.length > 0 ? starList.reduce((a, b) => a + b, 0) / starList.length : 0;
      const completionRate = levels.length > 0 ? doneCount / levels.length : 0;
      return { pack, levels, doneCount, avgStars, completionRate };
    })
    .sort((a, b) => {
      if (b.completionRate !== a.completionRate) return b.completionRate - a.completionRate;
      if (b.avgStars !== a.avgStars) return b.avgStars - a.avgStars;
      return a.pack.title.localeCompare(b.pack.title);
    });
  const weakestPackId = [...rankedPackedLevels]
    .sort((a, b) => {
      if (a.completionRate !== b.completionRate) return a.completionRate - b.completionRate;
      if (a.avgStars !== b.avgStars) return a.avgStars - b.avgStars;
      return a.pack.title.localeCompare(b.pack.title);
    })[0]?.pack.id;
  const weakestPack = rankedPackedLevels.find((x) => x.pack.id === weakestPackId) ?? null;
  const weakPackSuggestion = weakestPack
    ? `本周建议优先练「${weakestPack.pack.title}」：完成 ${weakestPack.doneCount}/${weakestPack.levels.length}，平均星级 ${weakestPack.avgStars.toFixed(
        1
      )}。`
    : null;

  return (
    <>
      <h1>小棋童 · 围棋启蒙</h1>
      <p className="sub">
        大棋盘、大按钮，适合手机与平板 · 可安装到桌面离线玩
      </p>
      <DailyTasksCard
        snapshot={dailyTasks}
        highlightTaskId={highlightedDailyTaskId}
        celebrateAllDone={celebrateDailyAllDone}
      />
      <RankProgressCard rank={rankProgress} />
      <WeeklyReportCard
        report={weeklyReport}
        onExportFullReview={onExportFullReview}
        onExportFullReviewMarkdown={onExportFullReviewMarkdown}
      />
      <MatchGrowthHistoryCard
        items={matchGrowthHistory}
        onClear={onClearMatchGrowthHistory}
      />
      <div className="menu">
        <button type="button" className="btn" onClick={onFree}>
          双人对弈（9 路 · 吃{WIN_CAPTURE_COUNT}子胜）
        </button>
        <p className="sub" style={{ marginTop: "0.35rem", marginBottom: "0.35rem" }}>
          与电脑下（我执黑）
        </p>
        <button type="button" className="btn" onClick={onAiGentle}>
          温和 · 少进攻
        </button>
        <button type="button" className="btn btn-secondary" onClick={onAiNormal}>
          标准 · 会优先吃子
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOnline}>
          在线对弈（需先启动房间服务）
        </button>
        <button type="button" className="btn btn-secondary" onClick={onSpectate}>
          在线观战
        </button>
      </div>
      <PreferenceRow
        sound={sound}
        haptics={haptics}
        confirmMove={confirmMove}
        onSound={onSound}
        onHaptics={onHaptics}
        onConfirmMove={onConfirmMove}
      />
      <p className="sub" style={{ marginTop: "1.25rem", marginBottom: "0.35rem" }}>
        吃子练习 · 进度 {clearedN}/{totalN}（保存在本机）
      </p>
      <p className="sub" style={{ marginTop: "0.2rem", marginBottom: "0.35rem" }}>
        {nextHint}
      </p>
      <div className="menu">
        <button type="button" className="btn" onClick={onContinuePractice}>
          继续练习
        </button>
      </div>
      <p className="sub" style={{ marginTop: "0.35rem", marginBottom: "0.5rem" }}>
        题包选关：按主题练习更高效
      </p>
      <p
        className="sub"
        style={{ marginTop: 0, marginBottom: "0.5rem", fontSize: "0.88rem", opacity: 0.78 }}
      >
        第四关练左右连提，第九关练上下连提；第五关与第十关都是角上一口气（右上与左下）。
      </p>
      {weakPackSuggestion ? (
        <p className="hint hint--compact weak-pack-suggestion">{weakPackSuggestion}</p>
      ) : null}
      {weakestPack ? (
        <div className="menu" style={{ marginBottom: "0.6rem" }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const levels = weakestPack.levels;
              if (levels.length === 0) return;
              const firstUncleared = levels.find((l) => !isPracticeCleared(l.id)) ?? levels[0]!;
              const idx = levelIndexById.get(firstUncleared.id);
              if (idx != null) onPracticeLevel(idx);
            }}
          >
            优先练薄弱题包（{weakestPack.pack.title}）
          </button>
        </div>
      ) : null}
      {rankedPackedLevels.map(({ pack, levels, doneCount, avgStars }, rankIdx) => (
        <section className="pack-card" key={pack.id} aria-label={pack.title}>
          <p className="pack-title">
            #{rankIdx + 1} {pack.title}
          </p>
          {pack.id === weakestPackId ? (
            <p className="pack-weak-badge">建议优先练 · 当前薄弱题包</p>
          ) : null}
          <p className="pack-meta">
            {`完成 ${doneCount}/${levels.length} · 平均星级 ${avgStars.toFixed(1)}`}
          </p>
          <p className="sub" style={{ marginTop: "0.1rem", marginBottom: "0.5rem", textAlign: "left" }}>
            {pack.subtitle}
          </p>
          <div className="menu" style={{ marginBottom: "0.5rem" }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={levels.length === 0}
              onClick={() => {
                if (levels.length === 0) return;
                const firstUncleared = levels.find((l) => !isPracticeCleared(l.id)) ?? levels[0]!;
                const idx = levelIndexById.get(firstUncleared.id);
                if (idx != null) onPracticeLevel(idx);
              }}
            >
              本包开练（从未通关关卡开始）
            </button>
          </div>
          <div className="menu">
            {levels.map((l) => {
              const idx = levelIndexById.get(l.id);
              if (idx == null) return null;
              const done = isPracticeCleared(l.id);
              const stars = practiceStars[l.id] ?? 0;
              const starLabel = stars > 0 ? ` · ${"★".repeat(stars)}` : "";
              return (
                <div className="practice-row" key={l.id}>
                  <button
                    type="button"
                    className={
                      done ? "btn btn-secondary practice-done" : "btn btn-secondary"
                    }
                    title={l.hint}
                    aria-label={`${l.title}。${l.hint}`}
                    onClick={() => onPracticeLevel(idx)}
                  >
                    {done ? `${l.title} ✓${starLabel}` : l.title}
                  </button>
                  {done ? (
                    <button
                      type="button"
                      className="btn-clear-one"
                      title="取消本关通关标记"
                      aria-label={`取消 ${l.title} 通关标记`}
                      onClick={() => onClearLevel(l.id)}
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <p className="sub" style={{ marginTop: "1rem", marginBottom: "0.35rem" }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClearProgress}
          style={{ minHeight: 44, fontSize: "0.95rem" }}
        >
          清空练习通关记录
        </button>
      </p>
      <p
        className="sub"
        style={{ marginTop: 0, marginBottom: 0, fontSize: "0.88rem", opacity: 0.75 }}
      >
        仅删除本机保存的「已通关」标记，不影响对局与音效设置
      </p>
      <p className="hint" style={{ marginTop: "1.25rem" }}>
        双人对弈与电脑对弈：
        <strong>先吃到 {WIN_CAPTURE_COUNT} 颗对方棋子即胜</strong>
        ；双方各停一手（连续两手 Pass）且未达成吃子时，提子多的一方胜，相同则和棋。吃子练习中你执黑，达到关卡目标即过关。
      </p>
      {showAnalyticsDebug ? <AnalyticsDebugPanel /> : null}
    </>
  );
}

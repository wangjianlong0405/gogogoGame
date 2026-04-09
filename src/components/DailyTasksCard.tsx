import type { DailyTaskId, DailyTasksSnapshot } from "../settings/dailyTasks";

type Props = {
  snapshot: DailyTasksSnapshot;
  highlightTaskId: DailyTaskId | null;
  celebrateAllDone: boolean;
};

export function DailyTasksCard({ snapshot, highlightTaskId, celebrateAllDone }: Props) {
  return (
    <section
      className={`daily-card${snapshot.allDone ? " daily-card--all-done" : ""}${
        celebrateAllDone ? " daily-card--celebrate" : ""
      }`}
      aria-label="今日任务"
    >
      <div className="daily-card-head">
        <strong>今日任务</strong>
        <span className="daily-streak">连续打卡 {snapshot.streak} 天</span>
      </div>
      {snapshot.allDone ? (
        <p className="daily-all-done-badge" role="status" aria-live="polite">
          🎉 今日全完成 · 保持节奏真棒
        </p>
      ) : null}
      <div className="daily-list">
        {snapshot.tasks.map((t) => (
          <div
            className={`daily-item${t.completed ? " daily-item--done" : ""}${
              highlightTaskId === t.id ? " daily-item--flash" : ""
            }`}
            key={t.id}
          >
            <div className="daily-item-main">
              <span>{t.completed ? "✅" : "⬜️"} {t.title}</span>
              <div className="daily-progress-bar" aria-hidden>
                <span
                  className="daily-progress-fill"
                  style={{ width: `${Math.round((t.done / t.target) * 100)}%` }}
                />
              </div>
            </div>
            <span className="daily-progress">{t.done}/{t.target}</span>
          </div>
        ))}
      </div>
      <p className="sub" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
        {snapshot.allDone ? "今日任务已完成，明天再来打卡！" : "完成任务可保持连续打卡。"}
      </p>
    </section>
  );
}

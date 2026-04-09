import { useMemo, useState } from "react";
import type { MatchGrowthHistoryItem } from "../settings/matchGrowthHistory";

type Props = {
  items: MatchGrowthHistoryItem[];
  onClear: () => void;
};

type ScopeFilter = "all" | "online" | "local";

function fmtTime(ts: number): string {
  const d = new Date(ts);
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  const h = `${d.getHours()}`.padStart(2, "0");
  const min = `${d.getMinutes()}`.padStart(2, "0");
  return `${m}/${day} ${h}:${min}`;
}

export function MatchGrowthHistoryCard({ items, onClear }: Props) {
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("all");
  const filtered = useMemo(() => {
    if (scopeFilter === "all") return items;
    return items.filter((it) => it.scope === scopeFilter);
  }, [items, scopeFilter]);

  const exportText = async () => {
    const lines = filtered.map((it) => {
      const resultText = it.result === "win" ? "胜" : it.result === "draw" ? "和" : "负";
      const delta = `${it.delta >= 0 ? "+" : ""}${it.delta}`;
      return `${fmtTime(it.ts)} | ${it.scope === "online" ? "在线" : "本地"} | ${resultText} | 积分 ${delta} | ${it.rankBefore}->${it.rankAfter} | 当前积分 ${it.pointsAfter}`;
    });
    const text = lines.length
      ? `成长历史导出（${scopeFilter === "all" ? "全部" : scopeFilter === "online" ? "在线" : "本地"}）\n${lines.join("\n")}`
      : "暂无可导出的成长历史记录";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        window.prompt("复制成长历史（手动复制）", text);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <section className="history-card" aria-label="成长历史">
      <div className="history-head">
        <strong>最近成长历史（10局）</strong>
        <div className="history-head-actions">
          <button type="button" className="btn btn-secondary" onClick={exportText}>
            导出文本
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClear}>
            清空
          </button>
        </div>
      </div>
      <div className="history-filters">
        <button
          type="button"
          className={`btn btn-secondary history-filter-btn${
            scopeFilter === "all" ? " history-filter-btn--active" : ""
          }`}
          onClick={() => setScopeFilter("all")}
        >
          全部
        </button>
        <button
          type="button"
          className={`btn btn-secondary history-filter-btn${
            scopeFilter === "online" ? " history-filter-btn--active" : ""
          }`}
          onClick={() => setScopeFilter("online")}
        >
          在线
        </button>
        <button
          type="button"
          className={`btn btn-secondary history-filter-btn${
            scopeFilter === "local" ? " history-filter-btn--active" : ""
          }`}
          onClick={() => setScopeFilter("local")}
        >
          本地
        </button>
      </div>
      {filtered.length === 0 ? (
        <p className="sub" style={{ margin: "0.4rem 0 0", textAlign: "left" }}>
          当前筛选下暂无记录，先去完成一局人机或在线对弈。
        </p>
      ) : (
        <div className="history-list">
          {filtered.map((it, idx) => (
            <p className="history-item" key={`${it.ts}-${idx}`}>
              <code>{fmtTime(it.ts)}</code>
              {" · "}
              {it.scope === "online" ? "在线" : "本地"}
              {" · "}
              {it.result === "win" ? "胜" : it.result === "draw" ? "和" : "负"}
              {" · "}积分 {it.delta >= 0 ? "+" : ""}
              {it.delta}
              {" · "}
              {it.rankBefore}→{it.rankAfter}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}


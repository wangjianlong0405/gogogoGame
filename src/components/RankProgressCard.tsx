import type { RankProgress } from "../settings/rankProgress";
import { currentRankName, nextRank } from "../settings/rankProgress";

type Props = {
  rank: RankProgress;
};

export function RankProgressCard({ rank }: Props) {
  const current = currentRankName(rank.points);
  const next = nextRank(rank.points);
  const total = rank.wins + rank.draws + rank.losses;
  const progressText = next
    ? `距 ${next.name} 还差 ${Math.max(0, next.min - rank.points)} 分`
    : "已达到当前最高段位";

  return (
    <section className="rank-card" aria-label="段位成长">
      <div className="rank-head">
        <strong>成长段位</strong>
        <span className="rank-name">{current}</span>
      </div>
      <p className="sub" style={{ margin: "0.35rem 0", textAlign: "left" }}>
        积分：<strong>{rank.points}</strong> · {progressText}
      </p>
      <p className="sub" style={{ margin: 0, textAlign: "left" }}>
        战绩：胜 {rank.wins} / 和 {rank.draws} / 负 {rank.losses}
        {total > 0 ? `（共 ${total} 局）` : ""}
      </p>
    </section>
  );
}


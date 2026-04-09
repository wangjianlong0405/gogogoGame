import { hoshiIntersections } from "../go/hoshiStars";

type Props = { size: number };

/** 覆盖在棋盘上、位于落子层之下的星位点（装饰，不参与点击） */
export function BoardHoshi({ size }: Props) {
  const points = hoshiIntersections(size);
  if (points.length === 0) return null;

  return (
    <div className="board-hoshi" aria-hidden>
      {points.map((p, i) => (
        <span
          key={`${p.x},${p.y},${i}`}
          className="board-hoshi-dot"
          style={{
            left: `${((p.x + 0.5) / size) * 100}%`,
            top: `${((p.y + 0.5) / size) * 100}%`,
          }}
        />
      ))}
    </div>
  );
}

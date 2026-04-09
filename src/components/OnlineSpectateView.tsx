import type { CSSProperties } from "react";
import type { GamePublicState } from "../net/protocol";
import { formatSpectatorStatusLine } from "../net/protocol";
import { BLACK, EMPTY, WHITE } from "../go/types";
import { BoardHoshi } from "./BoardHoshi";
import { PreferenceRow } from "./PreferenceRow";
import type { SpectateGuessStats } from "../settings/spectateGuessStats";

type Props = {
  state: GamePublicState;
  roomId: string;
  spectateTaskRemainingSec?: number | null;
  guessPending: { x: number; y: number } | null;
  guessStats: SpectateGuessStats;
  onGuessCell: (x: number, y: number) => void;
  onClearGuessStats: () => void;
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  onBack: () => void;
};

export function OnlineSpectateView({
  state,
  roomId,
  spectateTaskRemainingSec,
  guessPending,
  guessStats,
  onGuessCell,
  onClearGuessStats,
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  onBack,
}: Props) {
  const s = state.size;
  const b = state.board;

  const gridStyle = {
    gridTemplateColumns: `repeat(${s}, 1fr)`,
    gridTemplateRows: `repeat(${s}, 1fr)`,
    "--cells": s,
  } as CSSProperties;

  return (
    <>
      <div className="game-bar">
        <div className="game-bar-left">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onBack}
            style={{ minHeight: 44, padding: "8px 14px", fontSize: "1rem" }}
          >
            退出观战
          </button>
        </div>
        <div className="status">{formatSpectatorStatusLine(state)}</div>
      </div>

      <p className="hint hint--compact" style={{ marginTop: "0.35rem" }}>
        房间 {roomId} · <strong>仅观战</strong>，不落子
      </p>
      {spectateTaskRemainingSec != null ? (
        <p className="hint hint--compact" style={{ marginTop: "0.45rem" }}>
          今日任务：观战还需 {spectateTaskRemainingSec} 秒
        </p>
      ) : null}
      <p className="hint hint--compact" style={{ marginTop: "0.45rem" }}>
        猜下一手：点一个空点后等待对局下一手揭晓
        {guessPending
          ? `（当前猜测 ${guessPending.x + 1},${guessPending.y + 1}）`
          : "（尚未选择）"}
      </p>
      <p className="sub" style={{ marginTop: "0.2rem", marginBottom: "0.4rem", textAlign: "left" }}>
        猜点战绩：命中 {guessStats.hit}/{guessStats.total}
      </p>
      <div className="menu" style={{ marginBottom: "0.6rem" }}>
        <button type="button" className="btn btn-secondary" onClick={onClearGuessStats}>
          清空猜点统计
        </button>
      </div>

      <div className="board-wrap">
        <div className="board board--spectate" style={gridStyle}>
          <BoardHoshi size={s} />
          {Array.from({ length: s * s }, (_, i) => {
            const x = i % s;
            const y = (i / s) | 0;
            const stone = b[y * s + x]!;
            const isLast =
              state.lastMove !== null &&
              state.lastMove.x === x &&
              state.lastMove.y === y;
            const isGuess =
              guessPending !== null && guessPending.x === x && guessPending.y === y;
            const className = ["cell", isLast ? "last-move" : "", isGuess ? "pending-cell" : ""]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={i}
                type="button"
                className={className}
                aria-label={`交叉点 ${x + 1},${y + 1}`}
                onClick={() => onGuessCell(x, y)}
                disabled={state.gameOver || stone !== EMPTY}
              >
                {stone === BLACK ? (
                  <span className="stone black" aria-hidden />
                ) : stone === WHITE ? (
                  <span className="stone white" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <PreferenceRow
        sound={sound}
        haptics={haptics}
        confirmMove={confirmMove}
        onSound={onSound}
        onHaptics={onHaptics}
        onConfirmMove={onConfirmMove}
      />
    </>
  );
}

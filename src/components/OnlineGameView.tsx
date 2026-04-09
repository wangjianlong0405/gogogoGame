import type { CSSProperties } from "react";
import type { GamePublicState, Role } from "../net/protocol";
import { formatOnlineStatusLine, roleToColor } from "../net/protocol";
import { BLACK, EMPTY, WHITE } from "../go/types";
import { BoardHoshi } from "./BoardHoshi";
import { PreferenceRow } from "./PreferenceRow";
import { ShareSpectatePanel } from "./ShareSpectatePanel";
import type { MatchGrowthSummary } from "../settings/matchGrowth";

type Props = {
  state: GamePublicState;
  role: Role;
  roomId: string;
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  onBack: () => void;
  onPass: () => void;
  onCellClick: (x: number, y: number) => void;
  growthSummary: MatchGrowthSummary | null;
};

export function OnlineGameView({
  state,
  role,
  roomId,
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  onBack,
  onPass,
  onCellClick,
  growthSummary,
}: Props) {
  const s = state.size;
  const b = state.board;
  const my = roleToColor(role);
  const myTurn = !state.gameOver && state.toPlay === my;
  const showPass = myTurn;

  const gridStyle = {
    gridTemplateColumns: `repeat(${s}, 1fr)`,
    gridTemplateRows: `repeat(${s}, 1fr)`,
    "--cells": s,
  } as CSSProperties;

  const roleLabel = role === "black" ? "黑棋" : "白棋";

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
            离开房间
          </button>
          {showPass ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onPass}
              style={{ minHeight: 44, padding: "8px 12px", fontSize: "0.95rem" }}
              title="停一手"
            >
              停一手
            </button>
          ) : null}
        </div>
        <div className="status">{formatOnlineStatusLine(state)}</div>
      </div>

      <p className="hint hint--compact" style={{ marginTop: "0.35rem" }}>
        房间 {roomId} · 你执<strong>{roleLabel}</strong>
        {!myTurn && !state.gameOver ? " · 等对方落子" : ""}
      </p>

      <div className="board-wrap">
        <div className="board" style={gridStyle}>
          <BoardHoshi size={s} />
          {Array.from({ length: s * s }, (_, i) => {
            const x = i % s;
            const y = (i / s) | 0;
            const stone = b[y * s + x]!;
            const isLast =
              state.lastMove !== null &&
              state.lastMove.x === x &&
              state.lastMove.y === y;
            const className = ["cell", isLast ? "last-move" : ""].filter(Boolean).join(" ");
            return (
              <button
                key={i}
                type="button"
                className={className}
                aria-label={`交叉点 ${x + 1},${y + 1}`}
                onClick={() => onCellClick(x, y)}
                disabled={!myTurn || stone !== EMPTY}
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

      <p className="hint">在线对局不落本地，规则与双人对弈相同；暂无在线悔棋。</p>
      {state.gameOver && growthSummary && growthSummary.scope === "online" ? (
        <p className="hint hint--compact">
          成长结算：{growthSummary.result === "win" ? "胜" : growthSummary.result === "draw" ? "和" : "负"}
          {" · "}积分 {growthSummary.delta >= 0 ? "+" : ""}
          {growthSummary.delta}
          {" · "}段位 {growthSummary.rankBefore} → {growthSummary.rankAfter}
          {" · "}当前积分 {growthSummary.pointsAfter}
          <br />
          建议：{growthSummary.suggestion}
        </p>
      ) : null}
      {state.gameOver ? (
        <ShareSpectatePanel roomId={roomId} title="本局已结束，可分享给朋友做复盘观战" />
      ) : null}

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

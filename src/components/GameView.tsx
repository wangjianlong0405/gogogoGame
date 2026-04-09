import type { CSSProperties } from "react";
import { PRACTICE_LEVELS } from "../data/practiceLevels";
import type { GameSession } from "../go/GameSession";
import { BLACK, WHITE } from "../go/types";
import { BoardHoshi } from "./BoardHoshi";
import { PreferenceRow } from "./PreferenceRow";
import type { MatchGrowthSummary } from "../settings/matchGrowth";

type Props = {
  session: GameSession;
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  practiceHint: { x: number; y: number } | null;
  pendingMove: { x: number; y: number } | null;
  confirmMoveActive: boolean;
  practiceWinStars: 1 | 2 | 3 | null;
  growthSummary: MatchGrowthSummary | null;
  onBack: () => void;
  onUndo: () => void;
  onPass: () => void;
  onRestartPractice: () => void;
  onHintPractice: () => void;
  onNextLevel: () => void;
  onRestartWon: () => void;
  onRematchCasual: () => void;
  onCellClick: (x: number, y: number) => void;
};

export function GameView({
  session,
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  practiceHint,
  pendingMove,
  confirmMoveActive,
  practiceWinStars,
  growthSummary,
  onBack,
  onUndo,
  onPass,
  onRestartPractice,
  onHintPractice,
  onNextLevel,
  onRestartWon,
  onRematchCasual,
  onCellClick,
}: Props) {
  const s = session.size;
  const b = session.board;

  const hasNextPractice =
    session.mode === "practice_capture" &&
    session.practiceWon() &&
    session.practiceLevelIndex >= 0 &&
    session.practiceLevelIndex < PRACTICE_LEVELS.length - 1;

  const casualWin =
    (session.mode === "free" || session.mode === "free_vs_ai") &&
    session.casualFinished();

  const showPass =
    (session.mode === "free" || session.mode === "free_vs_ai") &&
    !session.casualFinished() &&
    session.isHumanTurn();

  const gridStyle = {
    gridTemplateColumns: `repeat(${s}, 1fr)`,
    gridTemplateRows: `repeat(${s}, 1fr)`,
    "--cells": s,
  } as CSSProperties;

  /** 读屏：棋盘 aria-describedby 指向关卡说明（进行中在下方 hint，过关在胜利横幅内） */
  const practiceBoardDescId =
    session.mode === "practice_capture" && session.practiceLevelId
      ? `practice-board-desc-${session.practiceLevelId}`
      : undefined;

  /** 补充说明：通用落子/提示 +（可选）防误触；与 aria-describedby 的关卡目标分工 */
  const practiceAriaDetails =
    session.mode === "practice_capture" && !session.practiceWon()
      ? confirmMoveActive
        ? "practice-generic-hint practice-confirm-move-hint"
        : "practice-generic-hint"
      : undefined;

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
            返回
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!session.canUndo()}
            onClick={onUndo}
            style={{ minHeight: 44, padding: "8px 12px", fontSize: "0.95rem" }}
            title="撤销上一手"
          >
            悔棋
          </button>
          {showPass ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onPass}
              style={{ minHeight: 44, padding: "8px 12px", fontSize: "0.95rem" }}
              title="让对方下（停一手）"
            >
              停一手
            </button>
          ) : null}
          {session.mode === "practice_capture" && !session.practiceWon() ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onRestartPractice}
                style={{ minHeight: 44, padding: "8px 12px", fontSize: "0.95rem" }}
              >
                重开
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onHintPractice}
                style={{ minHeight: 44, padding: "8px 12px", fontSize: "0.95rem" }}
              >
                提示
              </button>
            </>
          ) : null}
        </div>
        <div className="status">{session.statusLine()}</div>
      </div>

      {session.mode === "practice_capture" && session.practiceWon() ? (
        <>
          <div className="win-banner">
            太棒了！完成目标提子数！（共 {session.practiceBlackMoves} 手）
            {practiceWinStars ? (
              <p
                className="sub"
                style={{
                  marginTop: "0.35rem",
                  marginBottom: 0,
                  fontSize: "0.92rem",
                  opacity: 0.92,
                  fontWeight: 700,
                }}
              >
                本关评级：{"★".repeat(practiceWinStars)}（提示越少、步数越少星级越高）
              </p>
            ) : null}
            {practiceBoardDescId ? (
              <p
                className="sub"
                id={practiceBoardDescId}
                style={{
                  marginTop: "0.5rem",
                  marginBottom: 0,
                  fontSize: "0.92rem",
                  opacity: 0.88,
                  fontWeight: 500,
                }}
              >
                <strong>{session.practiceLevelTitle}</strong> · 目标提{" "}
                {session.practiceTargetCaptures} 子
                {session.practiceLevelHint ? (
                  <>
                    <br />
                    <span>{session.practiceLevelHint}</span>
                  </>
                ) : null}
              </p>
            ) : session.practiceLevelHint ? (
              <p
                className="sub"
                style={{
                  marginTop: "0.5rem",
                  marginBottom: 0,
                  fontSize: "0.92rem",
                  opacity: 0.88,
                  fontWeight: 500,
                }}
              >
                {session.practiceLevelHint}
              </p>
            ) : null}
          </div>
          <div className="win-actions">
            {hasNextPractice ? (
              <button type="button" className="btn" onClick={onNextLevel}>
                下一关
              </button>
            ) : null}
            <button type="button" className="btn btn-secondary" onClick={onRestartWon}>
              再玩一次
            </button>
          </div>
        </>
      ) : null}

      {casualWin ? (
        <>
          <div className="win-banner">{session.statusLine()}</div>
          {growthSummary && growthSummary.scope === "local" ? (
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
          <div className="win-actions">
            <button type="button" className="btn btn-secondary" onClick={onRematchCasual}>
              再来一局
            </button>
          </div>
        </>
      ) : null}

      {session.mode === "practice_capture" &&
      session.practiceLevelTitle &&
      !session.practiceWon() ? (
        <p className="hint" id={practiceBoardDescId}>
          <strong>{session.practiceLevelTitle}</strong> · 目标提{" "}
          {session.practiceTargetCaptures} 子
          {session.practiceLevelHint ? (
            <>
              <br />
              <span style={{ fontWeight: 500, opacity: 0.92 }}>
                {session.practiceLevelHint}
              </span>
            </>
          ) : null}
        </p>
      ) : null}

      <div
        className="board-wrap"
        {...(practiceBoardDescId
          ? {
              role: "group",
              "aria-label": "棋盘",
              "aria-describedby": practiceBoardDescId,
              ...(practiceAriaDetails
                ? { "aria-details": practiceAriaDetails }
                : {}),
            }
          : {})}
      >
        <div className="board" style={gridStyle}>
          <BoardHoshi size={s} />
          {Array.from({ length: s * s }, (_, i) => {
            const x = i % s;
            const y = (i / s) | 0;
            const stone = b[y * s + x];
            const isHint =
              practiceHint !== null && practiceHint.x === x && practiceHint.y === y;
            const isPending =
              pendingMove !== null &&
              pendingMove.x === x &&
              pendingMove.y === y &&
              confirmMoveActive;
            const isLastMove =
              session.lastMove !== null &&
              session.lastMove.x === x &&
              session.lastMove.y === y;
            let ariaExtra = "";
            if (isHint) ariaExtra = "（提示）";
            else if (isPending) ariaExtra = "（已选中，再点确认落子）";
            else if (isLastMove) ariaExtra = "（最后一手）";

            const className = [
              "cell",
              isHint ? "hint-cell" : "",
              isPending ? "pending-cell" : "",
              isLastMove ? "last-move" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={i}
                type="button"
                className={className}
                aria-label={`交叉点 ${x + 1},${y + 1}${ariaExtra}`}
                onClick={() => onCellClick(x, y)}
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

      {session.mode === "practice_capture" && !session.practiceWon() ? (
        <p
          className="hint"
          role="note"
          aria-live="polite"
          aria-atomic="true"
          id="practice-generic-hint"
        >
          把黑棋下在能让白棋没有气的地方。卡住时点「提示」：优先标「能提子最多」的点；若还不能提子，会标靠近白棋的点。
        </p>
      ) : null}

      {confirmMoveActive && !session.practiceWon() ? (
        <p className="hint hint--compact" role="note" id="practice-confirm-move-hint">
          练习防误触已开：先点空位选中，再点<strong>同一格</strong>
          落子；点别处可改选。
        </p>
      ) : null}

      <PreferenceRow
        sound={sound}
        haptics={haptics}
        confirmMove={confirmMove}
        onSound={onSound}
        onHaptics={onHaptics}
        onConfirmMove={onConfirmMove}
        confirmMoveAriaDescribedBy={
          session.mode === "practice_capture" &&
          !session.practiceWon() &&
          confirmMoveActive
            ? "practice-confirm-move-hint"
            : undefined
        }
      />
    </>
  );
}

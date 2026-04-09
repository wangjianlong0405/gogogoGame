import { feedbackAfterMove } from "../audio/feedback";
import type { GamePublicState } from "./protocol";

/** 在线 / 观战：服务端快照变化时播放与本地一致的落子/提子反馈（首帧不播） */
export function maybeFeedbackAfterPublicStateChange(
  prev: GamePublicState | null,
  cur: GamePublicState
): void {
  if (!prev) return;
  const boardSame = JSON.stringify(prev.board) === JSON.stringify(cur.board);
  const turnSame = prev.toPlay === cur.toPlay;
  const overSame = prev.gameOver === cur.gameOver;
  if (boardSame && turnSame && overSame) return;
  const capDelta =
    cur.gameBlackCaptures -
    prev.gameBlackCaptures +
    (cur.gameWhiteCaptures - prev.gameWhiteCaptures);
  if (capDelta > 0) feedbackAfterMove(capDelta);
  else feedbackAfterMove(0);
}

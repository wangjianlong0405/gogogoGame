import type { GameWinner } from "../go/GameSession";
import { BLACK, WHITE, colorName, type Color } from "../go/types";

/** 服务端权威、下发给双方的盘面快照 */
export type GamePublicState = {
  size: number;
  board: number[];
  toPlay: Color;
  gameBlackCaptures: number;
  gameWhiteCaptures: number;
  gameOver: boolean;
  gameWinner: GameWinner | null;
  gameEndReason: string;
  lastMove: { x: number; y: number } | null;
  winCaptureCount: number;
};

export type Role = "black" | "white";

export type ServerToClient =
  | {
      type: "joined";
      roomId: string;
      role: Role;
      state: GamePublicState;
      waitingForPeer: boolean;
      /** 断线后用其发 reconnectRoom 回到同一座位 */
      reconnectToken: string;
    }
  | { type: "state"; state: GamePublicState }
  | { type: "peerJoined" }
  | { type: "peerLeft"; reason?: string }
  /** 对方 TCP/WebSocket 异常断开，房间保留，可等待 reconnectRoom */
  | { type: "peerDisconnected" }
  /** 对方已通过 token 重连回座位 */
  | { type: "peerReconnected" }
  | { type: "error"; message: string }
  /** 观战：只读，后续与棋手一样收 state 广播 */
  | { type: "spectating"; roomId: string; state: GamePublicState };

export type ClientToServer =
  | { type: "createRoom" }
  | { type: "joinRoom"; roomId: string }
  | { type: "reconnectRoom"; roomId: string; token: string }
  | { type: "spectateRoom"; roomId: string }
  | { type: "move"; x: number; y: number }
  | { type: "pass" }
  | { type: "leave" };

/** 与 GameSession.statusLine 在休闲终局/进行中时一致的文案（在线无 AI） */
export function formatOnlineStatusLine(s: GamePublicState): string {
  if (s.gameOver) {
    const cap = `提子 黑${s.gameBlackCaptures} · 白${s.gameWhiteCaptures}`;
    if (s.gameWinner === "draw") {
      return `和棋！双方各停一手后提子相同（${cap}）`;
    }
    if (s.gameWinner === BLACK) {
      if (s.gameEndReason === "CAPTURE3") {
        return `黑胜！先吃到 ${s.winCaptureCount} 子（${cap}）`;
      }
      return `黑胜！双方连续停一手，提子更多（${cap}）`;
    }
    if (s.gameWinner === WHITE) {
      if (s.gameEndReason === "CAPTURE3") {
        return `白胜！先吃到 ${s.winCaptureCount} 子（${cap}）`;
      }
      return `白胜！双方连续停一手，提子更多（${cap}）`;
    }
    return `对局结束（${cap}）`;
  }
  const capHint = ` · 目标先吃 ${s.winCaptureCount} 子 · 提子 黑${s.gameBlackCaptures} · 白${s.gameWhiteCaptures}`;
  return `轮到 ${colorName(s.toPlay)}（在线）${capHint}`;
}

/** 观战顶栏 */
export function formatSpectatorStatusLine(s: GamePublicState): string {
  const t = formatOnlineStatusLine(s);
  if (t.includes("（在线）")) return t.replace("（在线）", "（观战）");
  return `${t} · 观战`;
}

export function roleToColor(role: Role): Color {
  return role === "black" ? BLACK : WHITE;
}

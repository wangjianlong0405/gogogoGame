/**
 * 在线对弈 / 观战：纯 WebSocket 房间服务（无 HTTP API）。
 *
 * 启动（本目录）：`npm start` 或 `npm run dev`（watch）
 * 根目录：`npm run server` / `npm run server:dev`
 *
 * 环境变量（均可选）：
 * - PORT              监听端口，默认 8765（前端默认连 ws://当前主机:8765，可用 VITE_WS_URL 覆盖）
 * - RECONNECT_TTL_MS  棋手掉线后凭 token 重连的宽限（毫秒），默认 60000
 *                     （与前端大厅文案默认 60s 对应；改时请同步 VITE_RECONNECT_TTL_SEC 或 src/net/reconnectUi.ts）
 * - MAX_SPECTATORS    单房间观战连接上限，默认 50
 * - RATE_WINDOW_MS    限流窗口毫秒，默认 10000
 * - RATE_LIMIT_CREATE 每窗口创建房间次数上限（按 IP），默认 8（<=0 关闭）
 * - RATE_LIMIT_JOIN   每窗口加入房间次数上限（按 IP），默认 16（<=0 关闭）
 * - RATE_LIMIT_RECONN 每窗口重连次数上限（按 IP），默认 24（<=0 关闭）
 * - RATE_LIMIT_SPECT  每窗口观战尝试次数上限（按 IP），默认 20（<=0 关闭）
 *
 * 依赖前端与同源的 `src/go/GameSession` 作为权威规则引擎；每 25s 对所有客户端 ping。
 */
import { randomBytes } from "node:crypto";
import type { WebSocket } from "ws";
import { WebSocketServer } from "ws";
import { GameSession } from "../src/go/GameSession";
import type { Color } from "../src/go/types";
import type { ClientToServer, Role, ServerToClient } from "../src/net/protocol";
import { roleToColor } from "../src/net/protocol";

const PORT = Number(process.env.PORT) || 8765;
const RECONNECT_TTL_MS = Number(process.env.RECONNECT_TTL_MS) || 60_000;
const MAX_SPECTATORS = Number(process.env.MAX_SPECTATORS) || 50;
const RATE_WINDOW_MS = Number(process.env.RATE_WINDOW_MS) || 10_000;
const RATE_LIMIT_CREATE = Number(process.env.RATE_LIMIT_CREATE) || 8;
const RATE_LIMIT_JOIN = Number(process.env.RATE_LIMIT_JOIN) || 16;
const RATE_LIMIT_RECONN = Number(process.env.RATE_LIMIT_RECONN) || 24;
const RATE_LIMIT_SPECT = Number(process.env.RATE_LIMIT_SPECT) || 20;

const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomRoomId(): string {
  let s = "";
  for (let i = 0; i < 6; i++) {
    s += ALPH[Math.floor(Math.random() * ALPH.length)]!;
  }
  return s;
}

function randomToken(): string {
  return randomBytes(24).toString("base64url");
}

type SockRole = Role | "spectator";

type Room = {
  id: string;
  session: GameSession;
  black: WebSocket | null;
  white: WebSocket | null;
  blackToken: string;
  whiteToken: string;
  spectators: Set<WebSocket>;
  /** 该座位异常掉线的时间；成功重连后置 null */
  blackVacatedAt: number | null;
  whiteVacatedAt: number | null;
};

const rooms = new Map<string, Room>();
const sockMeta = new Map<WebSocket, { roomId: string; role: SockRole }>();
const voluntaryLeaving = new Set<WebSocket>();
const sockIp = new Map<WebSocket, string>();
const rateHits = new Map<string, number[]>();

type RateAction = "create" | "join" | "reconnect" | "spectate";

function rateLimitOf(action: RateAction): number {
  switch (action) {
    case "create":
      return RATE_LIMIT_CREATE;
    case "join":
      return RATE_LIMIT_JOIN;
    case "reconnect":
      return RATE_LIMIT_RECONN;
    case "spectate":
      return RATE_LIMIT_SPECT;
    default:
      return 0;
  }
}

function isRateLimited(ip: string, action: RateAction): boolean {
  const limit = rateLimitOf(action);
  if (limit <= 0 || RATE_WINDOW_MS <= 0) return false;
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const key = `${action}:${ip}`;
  const arr = rateHits.get(key) ?? [];
  const recent = arr.filter((t) => t >= cutoff);
  if (recent.length >= limit) {
    rateHits.set(key, recent);
    return true;
  }
  recent.push(now);
  rateHits.set(key, recent);
  return false;
}

function getClientIp(ws: WebSocket): string {
  return sockIp.get(ws) ?? "unknown";
}

function send(ws: WebSocket, msg: ServerToClient): void {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function broadcastRoom(room: Room, msg: ServerToClient): void {
  const raw = JSON.stringify(msg);
  if (room.black?.readyState === 1) room.black.send(raw);
  if (room.white?.readyState === 1) room.white.send(raw);
  for (const sp of room.spectators) {
    if (sp.readyState === 1) sp.send(raw);
  }
}

function snapshot(room: Room) {
  return room.session.toPublicSnapshot();
}

function isLive(ws: WebSocket | null): boolean {
  return ws !== null && ws.readyState === 1;
}

function parseClient(raw: string): ClientToServer | null {
  try {
    const o = JSON.parse(raw) as ClientToServer;
    if (!o || typeof o !== "object" || !("type" in o)) return null;
    return o;
  } catch {
    return null;
  }
}

function normalizeRoomId(id: string): string {
  return id.trim().toUpperCase().replace(/\s+/g, "");
}

function closeAllSpectators(room: Room, message: string): void {
  for (const sp of room.spectators) {
    send(sp, { type: "error", message });
    try {
      sp.close();
    } catch {
      /* ignore */
    }
  }
  room.spectators.clear();
}

function deleteRoomIfEmpty(room: Room): void {
  if (isLive(room.black) || isLive(room.white)) return;
  closeAllSpectators(room, "房间已结束");
  rooms.delete(room.id);
}

function removeSocket(ws: WebSocket, voluntary: boolean): void {
  const meta = sockMeta.get(ws);
  sockIp.delete(ws);
  if (!meta) return;
  sockMeta.delete(ws);
  const room = rooms.get(meta.roomId);
  if (!room) return;

  if (meta.role === "spectator") {
    room.spectators.delete(ws);
    return;
  }

  if (meta.role === "black") {
    room.black = null;
    if (voluntary) {
      room.blackVacatedAt = null;
      if (isLive(room.white)) room.blackToken = randomToken();
    } else {
      room.blackVacatedAt = Date.now();
    }
  } else {
    room.white = null;
    if (voluntary) {
      room.whiteVacatedAt = null;
      if (isLive(room.black)) room.whiteToken = randomToken();
    } else {
      room.whiteVacatedAt = Date.now();
    }
  }

  const other = meta.role === "black" ? room.white : room.black;
  if (isLive(other)) {
    if (voluntary) {
      send(other!, { type: "peerLeft", reason: "对方已离开" });
    } else {
      send(other!, { type: "peerDisconnected" });
    }
  }

  deleteRoomIfEmpty(room);
}

function sendJoined(
  ws: WebSocket,
  room: Room,
  role: Role,
  waitingForPeer: boolean,
  token: string
): void {
  send(ws, {
    type: "joined",
    roomId: room.id,
    role,
    state: snapshot(room),
    waitingForPeer,
    reconnectToken: token,
  });
}

const wss = new WebSocketServer({ port: PORT });
console.info(
  `[gogogo] WebSocket 房间服务 ws://0.0.0.0:${PORT} · 重连时限 ${RECONNECT_TTL_MS / 1000}s`
);

const PING_MS = 25_000;
setInterval(() => {
  for (const c of wss.clients) {
    if (c.readyState === 1) c.ping();
  }
}, PING_MS);

wss.on("connection", (ws, req) => {
  const xff = req.headers["x-forwarded-for"];
  const xffIp = Array.isArray(xff) ? xff[0] : xff?.split(",")[0];
  const ip = xffIp?.trim() || req.socket.remoteAddress || "unknown";
  sockIp.set(ws, ip);

  ws.on("message", (buf) => {
    const msg = parseClient(buf.toString());
    if (!msg) {
      send(ws, { type: "error", message: "无效消息" });
      return;
    }

    if (msg.type === "spectateRoom") {
      if (isRateLimited(getClientIp(ws), "spectate")) {
        send(ws, { type: "error", message: "操作过于频繁，请稍后再试" });
        return;
      }
      if (sockMeta.has(ws)) {
        send(ws, { type: "error", message: "已在房间中" });
        return;
      }
      const id = normalizeRoomId(msg.roomId);
      const room = rooms.get(id);
      if (!room) {
        send(ws, { type: "error", message: "房间不存在或已结束" });
        return;
      }
      if (room.spectators.size >= MAX_SPECTATORS) {
        send(ws, {
          type: "error",
          message: `观战人数已满（上限 ${MAX_SPECTATORS}）`,
        });
        return;
      }
      room.spectators.add(ws);
      sockMeta.set(ws, { roomId: id, role: "spectator" });
      send(ws, {
        type: "spectating",
        roomId: id,
        state: snapshot(room),
      });
      return;
    }

    if (msg.type === "reconnectRoom") {
      if (isRateLimited(getClientIp(ws), "reconnect")) {
        send(ws, { type: "error", message: "操作过于频繁，请稍后再试" });
        return;
      }
      if (sockMeta.has(ws)) {
        send(ws, { type: "error", message: "已在房间中" });
        return;
      }
      const id = normalizeRoomId(msg.roomId);
      const room = rooms.get(id);
      if (!room) {
        send(ws, { type: "error", message: "房间不存在或已结束" });
        return;
      }
      const { token } = msg;
      if (token === room.blackToken) {
        if (
          room.blackVacatedAt != null &&
          Date.now() - room.blackVacatedAt > RECONNECT_TTL_MS
        ) {
          send(ws, {
            type: "error",
            message: `重连已超过 ${Math.round(RECONNECT_TTL_MS / 1000)} 秒，请重新开房`,
          });
          return;
        }
        const prevBlack = room.black;
        if (prevBlack && prevBlack !== ws && prevBlack.readyState === 1) {
          sockMeta.delete(prevBlack);
          prevBlack.close();
        }
        room.black = ws;
        room.blackVacatedAt = null;
        sockMeta.set(ws, { roomId: id, role: "black" });
        const waiting = !isLive(room.white);
        sendJoined(ws, room, "black", waiting, room.blackToken);
        if (isLive(room.white)) {
          send(room.white!, { type: "peerReconnected" });
          broadcastRoom(room, { type: "state", state: snapshot(room) });
        }
        return;
      }
      if (room.whiteToken && token === room.whiteToken) {
        if (
          room.whiteVacatedAt != null &&
          Date.now() - room.whiteVacatedAt > RECONNECT_TTL_MS
        ) {
          send(ws, {
            type: "error",
            message: `重连已超过 ${Math.round(RECONNECT_TTL_MS / 1000)} 秒，请重新开房`,
          });
          return;
        }
        const prevWhite = room.white;
        if (prevWhite && prevWhite !== ws && prevWhite.readyState === 1) {
          sockMeta.delete(prevWhite);
          prevWhite.close();
        }
        room.white = ws;
        room.whiteVacatedAt = null;
        sockMeta.set(ws, { roomId: id, role: "white" });
        sendJoined(ws, room, "white", false, room.whiteToken);
        if (isLive(room.black)) {
          send(room.black!, { type: "peerReconnected" });
          broadcastRoom(room, { type: "state", state: snapshot(room) });
        }
        return;
      }
      send(ws, { type: "error", message: "重连凭证无效或已过期" });
      return;
    }

    if (msg.type === "createRoom") {
      if (isRateLimited(getClientIp(ws), "create")) {
        send(ws, { type: "error", message: "操作过于频繁，请稍后再试" });
        return;
      }
      if (sockMeta.has(ws)) {
        send(ws, { type: "error", message: "已在房间中" });
        return;
      }
      let id = randomRoomId();
      while (rooms.has(id)) id = randomRoomId();
      const session = new GameSession(9, "free");
      session.reset();
      const blackToken = randomToken();
      const room: Room = {
        id,
        session,
        black: ws,
        white: null,
        blackToken,
        whiteToken: "",
        spectators: new Set(),
        blackVacatedAt: null,
        whiteVacatedAt: null,
      };
      rooms.set(id, room);
      sockMeta.set(ws, { roomId: id, role: "black" });
      sendJoined(ws, room, "black", true, blackToken);
      return;
    }

    if (msg.type === "joinRoom") {
      if (isRateLimited(getClientIp(ws), "join")) {
        send(ws, { type: "error", message: "操作过于频繁，请稍后再试" });
        return;
      }
      if (sockMeta.has(ws)) {
        send(ws, { type: "error", message: "已在房间中" });
        return;
      }
      const id = normalizeRoomId(msg.roomId);
      const room = rooms.get(id);
      if (!room) {
        send(ws, { type: "error", message: "房间不存在或已结束" });
        return;
      }
      if (isLive(room.white)) {
        send(ws, { type: "error", message: "房间已满" });
        return;
      }
      if (room.whiteToken !== "" && !isLive(room.white)) {
        send(ws, {
          type: "error",
          message: "此房间等待原白方重连，无法用新房客加入",
        });
        return;
      }
      const whiteToken = randomToken();
      room.whiteToken = whiteToken;
      room.white = ws;
      sockMeta.set(ws, { roomId: id, role: "white" });
      sendJoined(ws, room, "white", false, whiteToken);
      if (isLive(room.black)) {
        send(room.black!, { type: "peerJoined" });
        broadcastRoom(room, { type: "state", state: snapshot(room) });
      }
      return;
    }

    const meta = sockMeta.get(ws);
    if (!meta) {
      send(ws, { type: "error", message: "请先创建、加入、重连或观战" });
      return;
    }
    const room = rooms.get(meta.roomId);
    if (!room) {
      send(ws, { type: "error", message: "房间已失效" });
      return;
    }

    if (meta.role === "spectator") {
      send(ws, { type: "error", message: "观战不可操作棋局" });
      return;
    }

    const myColor: Color = roleToColor(meta.role);

    if (msg.type === "leave") {
      voluntaryLeaving.add(ws);
      ws.close();
      return;
    }

    if (msg.type === "move") {
      if (room.session.gameOver) {
        send(ws, { type: "error", message: "对局已结束" });
        return;
      }
      if (room.session.toPlay !== myColor) {
        send(ws, { type: "error", message: "现在不是您的回合" });
        return;
      }
      const res = room.session.play(msg.x, msg.y);
      if (!res.ok) {
        send(ws, { type: "error", message: res.reason });
        return;
      }
      broadcastRoom(room, { type: "state", state: snapshot(room) });
      return;
    }

    if (msg.type === "pass") {
      if (room.session.gameOver) {
        send(ws, { type: "error", message: "对局已结束" });
        return;
      }
      if (room.session.toPlay !== myColor) {
        send(ws, { type: "error", message: "现在不是您的回合" });
        return;
      }
      room.session.pass();
      broadcastRoom(room, { type: "state", state: snapshot(room) });
      return;
    }
  });

  ws.on("close", () => {
    const vol = voluntaryLeaving.has(ws);
    voluntaryLeaving.delete(ws);
    removeSocket(ws, vol);
  });
});

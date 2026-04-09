import { useCallback, useRef, useState } from "react";
import type { GamePublicState, Role, ServerToClient } from "../net/protocol";
import {
  clearOnlineSeat,
  loadOnlineSeat,
  saveOnlineSeat,
} from "../net/reconnectStorage";

export type OnlineUiPhase =
  | "disconnected"
  | "connecting"
  | "ws_open"
  | "host_waiting"
  | "in_match";

type Options = {
  url: string;
  onServerError?: (message: string) => void;
  onPeerLeft?: (reason?: string) => void;
  onConnectionLost?: () => void;
  onPeerDisconnected?: () => void;
  onPeerReconnected?: () => void;
};

function parseServer(raw: string): ServerToClient | null {
  try {
    const o = JSON.parse(raw) as ServerToClient;
    if (!o || typeof o !== "object" || !("type" in o)) return null;
    return o;
  } catch {
    return null;
  }
}

/** WebSocket 房间：创建/加入/重连、同步权威 snapshot */
export function useOnlineWs(options: Options) {
  const optsRef = useRef(options);
  optsRef.current = options;

  const wsRef = useRef<WebSocket | null>(null);
  const phaseRef = useRef<OnlineUiPhase>("disconnected");
  const intentionalCloseRef = useRef(false);

  const [phase, setPhase] = useState<OnlineUiPhase>("disconnected");
  phaseRef.current = phase;

  const [snapshot, setSnapshot] = useState<GamePublicState | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);

  const attachMessageHandler = useCallback((ws: WebSocket) => {
    ws.onmessage = (ev) => {
      const msg = parseServer(String(ev.data));
      if (!msg) return;
      if (msg.type === "error") {
        optsRef.current.onServerError?.(msg.message);
        return;
      }
      if (msg.type === "joined") {
        setRoomId(msg.roomId);
        setRole(msg.role);
        setSnapshot(msg.state);
        saveOnlineSeat({
          roomId: msg.roomId,
          role: msg.role,
          token: msg.reconnectToken,
        });
        setPhase(msg.waitingForPeer ? "host_waiting" : "in_match");
        return;
      }
      if (msg.type === "peerJoined") {
        setPhase("in_match");
        return;
      }
      if (msg.type === "state") {
        setSnapshot(msg.state);
        return;
      }
      if (msg.type === "peerDisconnected") {
        optsRef.current.onPeerDisconnected?.();
        return;
      }
      if (msg.type === "peerReconnected") {
        optsRef.current.onPeerReconnected?.();
        return;
      }
      if (msg.type === "peerLeft") {
        optsRef.current.onPeerLeft?.(msg.reason);
        intentionalCloseRef.current = true;
        clearOnlineSeat();
        const w = wsRef.current;
        wsRef.current = null;
        if (w && w.readyState === WebSocket.OPEN) w.close();
        setPhase("disconnected");
        setSnapshot(null);
        setRole(null);
        setRoomId(null);
      }
    };
  }, []);

  const shutdownSocket = useCallback((sendLeave: boolean) => {
    const w = wsRef.current;
    wsRef.current = null;
    if (w && w.readyState === WebSocket.OPEN) {
      if (sendLeave) {
        try {
          w.send(JSON.stringify({ type: "leave" }));
        } catch {
          /* ignore */
        }
      }
      w.close();
    }
  }, []);

  /** 离开在线流程：关连接并清除本机座位凭证（返回首页等） */
  const disconnect = useCallback(() => {
    intentionalCloseRef.current = true;
    shutdownSocket(true);
    clearOnlineSeat();
    setPhase("disconnected");
    setSnapshot(null);
    setRole(null);
    setRoomId(null);
  }, [shutdownSocket]);

  const connect = useCallback(() => {
    intentionalCloseRef.current = true;
    shutdownSocket(true);
    intentionalCloseRef.current = false;
    setPhase("connecting");
    const url = optsRef.current.url;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => setPhase("ws_open");
    attachMessageHandler(ws);
    ws.onerror = () => {
      optsRef.current.onServerError?.("网络连接失败");
    };
    ws.onclose = () => {
      const voluntary = intentionalCloseRef.current;
      intentionalCloseRef.current = false;
      const wasInRoom =
        phaseRef.current === "in_match" || phaseRef.current === "host_waiting";

      if (wsRef.current === ws) {
        wsRef.current = null;
        setPhase("disconnected");
        setSnapshot(null);
        setRole(null);
        setRoomId(null);
      }

      if (!voluntary && wasInRoom) {
        optsRef.current.onConnectionLost?.();
      }
    };
  }, [attachMessageHandler, shutdownSocket]);

  /** 用 sessionStorage 中的凭证重连（不先清凭证） */
  const reconnectWithSavedSeat = useCallback(() => {
    const saved = loadOnlineSeat();
    if (!saved) {
      optsRef.current.onServerError?.("没有可恢复的座位");
      return;
    }
    intentionalCloseRef.current = false;
    shutdownSocket(false);
    setPhase("connecting");
    const url = optsRef.current.url;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => {
      setPhase("ws_open");
      ws.send(
        JSON.stringify({
          type: "reconnectRoom",
          roomId: saved.roomId,
          token: saved.token,
        })
      );
    };
    attachMessageHandler(ws);
    ws.onerror = () => {
      optsRef.current.onServerError?.("网络连接失败");
    };
    ws.onclose = () => {
      const voluntary = intentionalCloseRef.current;
      intentionalCloseRef.current = false;
      const wasInRoom =
        phaseRef.current === "in_match" || phaseRef.current === "host_waiting";

      if (wsRef.current === ws) {
        wsRef.current = null;
        setPhase("disconnected");
        setSnapshot(null);
        setRole(null);
        setRoomId(null);
      }

      if (!voluntary && wasInRoom) {
        optsRef.current.onConnectionLost?.();
      }
    };
  }, [attachMessageHandler, shutdownSocket]);

  const createRoom = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "createRoom" }));
  }, []);

  const joinRoom = useCallback((code: string) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "joinRoom", roomId: code.trim() }));
  }, []);

  const sendMove = useCallback((x: number, y: number) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "move", x, y }));
  }, []);

  const sendPass = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "pass" }));
  }, []);

  return {
    phase,
    snapshot,
    role,
    roomId,
    connect,
    disconnect,
    reconnectWithSavedSeat,
    createRoom,
    joinRoom,
    sendMove,
    sendPass,
  };
}

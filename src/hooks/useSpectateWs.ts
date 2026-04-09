import { useCallback, useRef, useState } from "react";
import type { GamePublicState, ServerToClient } from "../net/protocol";

export type SpectatePhase =
  | "disconnected"
  | "connecting"
  | "watching";

type Options = {
  url: string;
  onServerError?: (message: string) => void;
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

function normRoomId(id: string): string {
  return id.trim().toUpperCase().replace(/\s+/g, "");
}

/** 观战：只收 spectating + state */
export function useSpectateWs(options: Options) {
  const optsRef = useRef(options);
  optsRef.current = options;

  const wsRef = useRef<WebSocket | null>(null);

  const [phase, setPhase] = useState<SpectatePhase>("disconnected");
  const [snapshot, setSnapshot] = useState<GamePublicState | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);

  const shutdownSocket = useCallback(() => {
    const w = wsRef.current;
    wsRef.current = null;
    if (w && w.readyState === WebSocket.OPEN) {
      w.close();
    }
  }, []);

  const disconnect = useCallback(() => {
    shutdownSocket();
    setPhase("disconnected");
    setSnapshot(null);
    setRoomId(null);
  }, [shutdownSocket]);

  const startSpectate = useCallback(
    (rawCode: string) => {
      const code = normRoomId(rawCode);
      if (code.length < 4) {
        optsRef.current.onServerError?.("请输入房间号");
        return;
      }
      shutdownSocket();
      setPhase("connecting");
      setSnapshot(null);
      setRoomId(null);

      const url = optsRef.current.url;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "spectateRoom", roomId: code }));
      };

      ws.onmessage = (ev) => {
        const msg = parseServer(String(ev.data));
        if (!msg) return;
        if (msg.type === "error") {
          optsRef.current.onServerError?.(msg.message);
          return;
        }
        if (msg.type === "spectating") {
          setRoomId(msg.roomId);
          setSnapshot(msg.state);
          setPhase("watching");
          return;
        }
        if (msg.type === "state") {
          setSnapshot(msg.state);
          return;
        }
      };

      ws.onerror = () => {
        optsRef.current.onServerError?.("网络连接失败");
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
          setPhase("disconnected");
          setSnapshot(null);
          setRoomId(null);
        }
      };
    },
    [shutdownSocket]
  );

  return {
    phase,
    snapshot,
    roomId,
    disconnect,
    startSpectate,
  };
}

import { useState } from "react";
import type { OnlineUiPhase } from "../hooks/useOnlineWs";
import { WIN_CAPTURE_COUNT } from "../go/GameSession";
import { RECONNECT_TTL_SEC } from "../net/reconnectUi";
import { PreferenceRow } from "./PreferenceRow";
import { ShareSpectatePanel } from "./ShareSpectatePanel";

type Props = {
  phase: OnlineUiPhase;
  roomId: string | null;
  wsUrl: string;
  hasSavedSeat: boolean;
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  onReconnect: () => void;
  onResumeSeat: () => void;
  onForgetSeat: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onBack: () => void;
};

export function OnlineLobbyView({
  phase,
  roomId,
  wsUrl,
  hasSavedSeat,
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  onReconnect,
  onResumeSeat,
  onForgetSeat,
  onCreateRoom,
  onJoinRoom,
  onBack,
}: Props) {
  const [joinCode, setJoinCode] = useState("");

  return (
    <>
      <h1>在线对弈</h1>
      <p className="sub">
        9 路 · 先吃 {WIN_CAPTURE_COUNT} 子胜 · 异常断线后默认 {RECONNECT_TTL_SEC}{" "}
        秒内可用「恢复上一局」重连。
      </p>
      <p className="hint" style={{ marginTop: "0.5rem", fontSize: "0.85rem", opacity: 0.8 }}>
        连接：{wsUrl}
      </p>

      {phase === "connecting" ? (
        <p className="sub">正在连接服务器…</p>
      ) : null}
      {phase === "disconnected" ? (
        <div className="menu">
          <button type="button" className="btn" onClick={onReconnect}>
            连接服务器
          </button>
          {hasSavedSeat ? (
            <>
              <button type="button" className="btn" onClick={onResumeSeat}>
                恢复上一局（重连座位）
              </button>
              <button type="button" className="btn btn-secondary" onClick={onForgetSeat}>
                放弃本机座位记录
              </button>
            </>
          ) : null}
        </div>
      ) : null}

      {phase === "ws_open" ? (
        <div className="menu">
          {hasSavedSeat ? (
            <button type="button" className="btn" onClick={onResumeSeat}>
              恢复上一局
            </button>
          ) : null}
          <button type="button" className="btn" onClick={onCreateRoom}>
            创建房间（我执黑）
          </button>
          <p className="sub" style={{ marginTop: "0.35rem", marginBottom: "0.35rem" }}>
            加入房间（我执白）
          </p>
          <input
            type="text"
            className="join-input"
            placeholder="房间号 6 位"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={8}
            autoCapitalize="characters"
            style={{
              minHeight: 48,
              fontSize: "1.1rem",
              textAlign: "center",
              letterSpacing: "0.12em",
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.25)",
              background: "rgba(0,0,0,0.2)",
              color: "var(--text)",
              padding: "0 12px",
            }}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onJoinRoom(joinCode)}
            disabled={joinCode.trim().length < 4}
          >
            加入
          </button>
        </div>
      ) : null}

      {phase === "host_waiting" && roomId ? (
        <div className="win-banner" style={{ marginTop: "1rem" }}>
          房间号：<strong>{roomId}</strong>
          <p className="sub" style={{ marginBottom: 0 }}>
            把号码发给朋友，等对方加入后开始下棋。
          </p>
          <div style={{ marginTop: "0.75rem" }}>
            <ShareSpectatePanel roomId={roomId} title="可提前分享观战链接，朋友可围观等待开局" />
          </div>
        </div>
      ) : null}

      <PreferenceRow
        sound={sound}
        haptics={haptics}
        confirmMove={confirmMove}
        onSound={onSound}
        onHaptics={onHaptics}
        onConfirmMove={onConfirmMove}
      />

      <div className="menu" style={{ marginTop: "1.25rem" }}>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          返回首页
        </button>
      </div>
    </>
  );
}

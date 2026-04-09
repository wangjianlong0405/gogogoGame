import type { SpectatePhase } from "../hooks/useSpectateWs";
import { WIN_CAPTURE_COUNT } from "../go/GameSession";
import { PreferenceRow } from "./PreferenceRow";

type Props = {
  phase: SpectatePhase;
  spectateCode: string;
  onSpectateCodeChange: (v: string) => void;
  wsUrl: string;
  sound: boolean;
  haptics: boolean;
  confirmMove: boolean;
  onSound: (v: boolean) => void;
  onHaptics: (v: boolean) => void;
  onConfirmMove: (v: boolean) => void;
  onStartSpectate: () => void;
  onBack: () => void;
};

export function OnlineSpectateLobbyView({
  phase,
  spectateCode,
  onSpectateCodeChange,
  wsUrl,
  sound,
  haptics,
  confirmMove,
  onSound,
  onHaptics,
  onConfirmMove,
  onStartSpectate,
  onBack,
}: Props) {
  return (
    <>
      <h1>在线观战</h1>
      <p className="sub">
        输入房间号，仅观看 9 路 · 吃 {WIN_CAPTURE_COUNT} 子胜对局，不能落子。
      </p>
      <p className="hint" style={{ marginTop: "0.5rem", fontSize: "0.85rem", opacity: 0.8 }}>
        连接：{wsUrl}
      </p>

      {phase === "connecting" ? <p className="sub">正在连接…</p> : null}

      <div className="menu">
        <input
          type="text"
          placeholder="房间号"
          value={spectateCode}
          onChange={(e) => onSpectateCodeChange(e.target.value.toUpperCase())}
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
          className="btn"
          onClick={onStartSpectate}
          disabled={spectateCode.trim().length < 4 || phase === "connecting"}
        >
          开始观战
        </button>
      </div>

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

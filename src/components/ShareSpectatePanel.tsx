import { useMemo, useRef, useState } from "react";
import { trackEvent } from "../analytics/events";

type Props = {
  roomId: string;
  title?: string;
};

export function ShareSpectatePanel({ roomId, title }: Props) {
  const [showQr, setShowQr] = useState(false);
  const qrTrackedRef = useRef(false);

  const spectateLink = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}${window.location.pathname}?spectate=${encodeURIComponent(
      roomId
    )}`;
  }, [roomId]);

  const shareText = useMemo(
    () => `来观战小棋童对局：${spectateLink}\n房间号：${roomId}`,
    [spectateLink, roomId]
  );

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      trackEvent("share_copy_success");
    } catch {
      try {
        window.prompt("复制内容（手动复制）", text);
      } catch {
        /* ignore */
      }
    }
  };

  const qrUrl = useMemo(() => {
    const encoded = encodeURIComponent(spectateLink);
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encoded}`;
  }, [spectateLink]);

  return (
    <section className="share-panel" aria-label="分享观战">
      <p className="sub" style={{ margin: 0, textAlign: "left" }}>
        {title ?? "分享给朋友，打开即可直接观战"}
      </p>
      <div className="menu" style={{ marginTop: "0.55rem" }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            trackEvent("share_click", { action: "copy_link" });
            copyText(spectateLink);
          }}
        >
          复制观战链接
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            trackEvent("share_click", { action: "copy_template" });
            copyText(shareText);
          }}
        >
          复制分享文案
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            const next = !showQr;
            setShowQr(next);
            trackEvent("share_click", { action: "toggle_qr", show: next });
            if (next && !qrTrackedRef.current) {
              qrTrackedRef.current = true;
              trackEvent("share_qr_view");
            }
          }}
        >
          {showQr ? "收起二维码" : "显示二维码"}
        </button>
      </div>
      {showQr ? (
        <div className="share-qr-wrap">
          <img className="share-qr" src={qrUrl} alt="观战链接二维码" />
          <p className="hint hint--compact" style={{ marginTop: "0.5rem" }}>
            扫码可直接进入观战。若加载慢，可先用“复制观战链接”。
          </p>
        </div>
      ) : null}
    </section>
  );
}

import { useMemo, useState } from "react";
import {
  clearAnalyticsQueue,
  getAnalyticsQueue,
  type AnalyticsEvent,
} from "../analytics/events";

function fmtTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d
    .getMinutes()
    .toString()
    .padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
}

export function AnalyticsDebugPanel() {
  const [version, setVersion] = useState(0);
  // version 作刷新扳机，非 getAnalyticsQueue 的实参
  const queue = useMemo(() => getAnalyticsQueue(), [version]); // eslint-disable-line react-hooks/exhaustive-deps -- intentional bump
  const latest: AnalyticsEvent[] = queue.slice(-8).reverse();

  const copyAll = async () => {
    const text = JSON.stringify(queue, null, 2);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        window.prompt("复制埋点队列（手动复制）", text);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <section className="debug-panel" aria-label="埋点调试面板">
      <div className="debug-head">
        <strong>埋点调试（开发）</strong>
        <span>{queue.length} 条</span>
      </div>
      <div className="debug-actions">
        <button type="button" className="btn btn-secondary" onClick={() => setVersion((v) => v + 1)}>
          刷新
        </button>
        <button type="button" className="btn btn-secondary" onClick={copyAll}>
          复制 JSON
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            clearAnalyticsQueue();
            setVersion((v) => v + 1);
          }}
        >
          清空队列
        </button>
      </div>
      <div className="debug-list">
        {latest.length === 0 ? (
          <p className="sub" style={{ margin: 0, textAlign: "left" }}>
            暂无埋点事件
          </p>
        ) : (
          latest.map((e, idx) => (
            <p key={`${e.ts}-${idx}`} className="debug-item">
              <code>{fmtTime(e.ts)}</code> · <code>{e.event}</code>
            </p>
          ))
        )}
      </div>
    </section>
  );
}

import { useState, useRef, useEffect } from "react";
import type { WeeklyReport } from "../settings/weeklyReport";

type Props = {
  report: WeeklyReport;
  onExportFullReview?: () => void;
  onExportFullReviewMarkdown?: () => void;
};

export function WeeklyReportCard({
  report,
  onExportFullReview,
  onExportFullReviewMarkdown,
}: Props) {
  const [openExportMenu, setOpenExportMenu] = useState(false);
  const exportMenuRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openExportMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = exportMenuRootRef.current;
      if (!root || root.contains(e.target as Node)) return;
      setOpenExportMenu(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [openExportMenu]);

  const exportText = async () => {
    const text =
      `家长周报（近7天 ${report.rangeLabel}）\n` +
      `活跃天数：${report.activeDays} 天\n` +
      `练习通关：${report.practiceClears} 次\n` +
      `提示使用：${report.practiceHints} 次\n` +
      `完成对局：${report.matches} 局\n` +
      `观战次数：${report.spectates} 次\n` +
      `分享互动：${report.shares} 次\n` +
      `建议：${report.suggestion}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        window.prompt("复制周报（手动复制）", text);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <section className="weekly-card" aria-label="家长周报">
      <div className="weekly-head">
        <strong>家长周报</strong>
        <div className="weekly-export-dropdown-root" ref={exportMenuRootRef}>
          <div className="weekly-head-actions">
            <span className="weekly-range">近7天 · {report.rangeLabel}</span>
            <button
              type="button"
              className="btn btn-secondary weekly-export-btn"
              onClick={() => setOpenExportMenu((v) => !v)}
              aria-expanded={openExportMenu}
              aria-haspopup="true"
            >
              导出复盘
            </button>
          </div>
          {openExportMenu ? (
            <div className="weekly-export-menu" role="menu">
              <button
                type="button"
                className="btn btn-secondary weekly-export-btn"
                role="menuitem"
                onClick={() => {
                  exportText();
                  setOpenExportMenu(false);
                }}
              >
                导出周报文本
              </button>
              {onExportFullReview ? (
                <button
                  type="button"
                  className="btn btn-secondary weekly-export-btn"
                  role="menuitem"
                  onClick={() => {
                    onExportFullReview();
                    setOpenExportMenu(false);
                  }}
                >
                  导出整包文本
                </button>
              ) : null}
              {onExportFullReviewMarkdown ? (
                <button
                  type="button"
                  className="btn btn-secondary weekly-export-btn"
                  role="menuitem"
                  onClick={() => {
                    onExportFullReviewMarkdown();
                    setOpenExportMenu(false);
                  }}
                >
                  导出整包 Markdown
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <p className="sub" style={{ margin: "0.4rem 0", textAlign: "left" }}>
        活跃 {report.activeDays} 天 · 练习通关 {report.practiceClears} 次 · 提示{" "}
        {report.practiceHints} 次
      </p>
      <p className="sub" style={{ margin: "0.25rem 0", textAlign: "left" }}>
        对局 {report.matches} 局 · 观战 {report.spectates} 次 · 分享互动 {report.shares} 次
      </p>
      <p className="hint hint--compact" style={{ marginTop: "0.5rem" }}>
        建议：{report.suggestion}
      </p>
    </section>
  );
}


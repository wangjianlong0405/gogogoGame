import { useCallback, useEffect, useRef, useState } from "react";
import { feedbackAfterMove, feedbackPracticeClear } from "./audio/feedback";
import { useAppToastState } from "./hooks/useAppToastState";
import { HomeView } from "./components/HomeView";
import { GameView } from "./components/GameView";
import { OnlineGameView } from "./components/OnlineGameView";
import { OnlineLobbyView } from "./components/OnlineLobbyView";
import { OnlineSpectateLobbyView } from "./components/OnlineSpectateLobbyView";
import { OnlineSpectateView } from "./components/OnlineSpectateView";
import { OnboardingModal } from "./components/OnboardingModal";
import { useOnlineWs } from "./hooks/useOnlineWs";
import { useSpectateWs } from "./hooks/useSpectateWs";
import { maybeFeedbackAfterPublicStateChange } from "./net/publicStateFeedback";
import type { GamePublicState } from "./net/protocol";
import { roleToColor } from "./net/protocol";
import { RECONNECT_TTL_SEC } from "./net/reconnectUi";
import { clearOnlineSeat, hasSavedOnlineSeat } from "./net/reconnectStorage";
import { PRACTICE_LEVELS } from "./data/practiceLevels";
import { GameSession } from "./go/GameSession";
import { BLACK, EMPTY, WHITE } from "./go/types";
import {
  clearPracticeLevel,
  clearPracticeProgress,
  firstUnclearedPracticeIndex,
  isPracticeCleared,
  recordPracticeCleared,
} from "./settings/progress";
import { TOAST_HIDE_LONG_MS } from "./settings/toastEnv";
import {
  isConfirmMoveEnabled,
  isHapticsEnabled,
  isSoundEnabled,
  setConfirmMoveEnabled,
  setHapticsEnabled,
  setSoundEnabled,
} from "./settings/preferences";
import {
  addDailyTaskProgress,
  getDailyTasksSnapshot,
  type DailyTaskId,
  type DailyTasksSnapshot,
} from "./settings/dailyTasks";
import { trackEvent } from "./analytics/events";
import { isOnboardingDone, markOnboardingDone } from "./settings/onboarding";
import {
  calcPracticeStars,
  clearPracticeStars,
  clearPracticeStarsLevel,
  getAllPracticeStars,
  recordPracticeStars,
} from "./settings/practiceStars";
import {
  applyRankResult,
  currentRankName,
  getRankProgress,
  type RankProgress,
  winnerToResult,
} from "./settings/rankProgress";
import { getWeeklyReport, type WeeklyReport } from "./settings/weeklyReport";
import {
  clearSpectateGuessStats,
  loadSpectateGuessStats,
  saveSpectateGuessStats,
  type SpectateGuessStats,
} from "./settings/spectateGuessStats";
import {
  suggestionForResult,
  type MatchGrowthSummary,
} from "./settings/matchGrowth";
import {
  appendMatchGrowthHistory,
  clearMatchGrowthHistory,
  loadMatchGrowthHistory,
  type MatchGrowthHistoryItem,
} from "./settings/matchGrowthHistory";

const AI_THINK_DELAY_MS = 380;

type Screen = "home" | "game" | "online" | "spectate";

export function App() {
  const sessionRef = useRef(new GameSession());
  const [ver, setVer] = useState(0);
  const refresh = useCallback(() => setVer((v) => v + 1), []);

  const [screen, setScreen] = useState<Screen>("home");
  const [practiceHint, setPracticeHint] = useState<{ x: number; y: number } | null>(
    null
  );
  const [pendingMove, setPendingMove] = useState<{ x: number; y: number } | null>(
    null
  );
  const { toastPayload, toast, toastMaybeLong } = useAppToastState();
  const [showOnboarding, setShowOnboarding] = useState(() => !isOnboardingDone());
  const [dailyTasks, setDailyTasks] = useState<DailyTasksSnapshot>(() =>
    getDailyTasksSnapshot()
  );
  const [practiceHintUses, setPracticeHintUses] = useState(0);
  const [practiceWinStars, setPracticeWinStars] = useState<1 | 2 | 3 | null>(null);
  const [practiceStars, setPracticeStars] = useState<Record<string, 1 | 2 | 3>>(() =>
    getAllPracticeStars()
  );
  const [rankProgress, setRankProgress] = useState<RankProgress>(() => getRankProgress());
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport>(() => getWeeklyReport());
  const [matchGrowthSummary, setMatchGrowthSummary] = useState<MatchGrowthSummary | null>(
    null
  );
  const [matchGrowthHistory, setMatchGrowthHistory] = useState<MatchGrowthHistoryItem[]>(
    () => loadMatchGrowthHistory()
  );
  const [spectateGuessPending, setSpectateGuessPending] = useState<{ x: number; y: number } | null>(
    null
  );
  const [spectateGuessStats, setSpectateGuessStats] = useState<SpectateGuessStats>(() =>
    loadSpectateGuessStats()
  );
  const [highlightedDailyTaskId, setHighlightedDailyTaskId] = useState<DailyTaskId | null>(
    null
  );
  const [celebrateDailyAllDone, setCelebrateDailyAllDone] = useState(false);
  const dailyTasksRef = useRef(dailyTasks);
  const [spectateTaskRemainingSec, setSpectateTaskRemainingSec] = useState<number | null>(
    null
  );

  const [prefs, setPrefs] = useState(() => ({
    sound: isSoundEnabled(),
    haptics: isHapticsEnabled(),
    confirm: isConfirmMoveEnabled(),
  }));
  const [showAnalyticsDebug] = useState(() => {
    if (import.meta.env.DEV) return true;
    try {
      const q = new URLSearchParams(window.location.search);
      return q.get("debugAnalytics") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    dailyTasksRef.current = dailyTasks;
  }, [dailyTasks]);

  const addTask = useCallback(
    (taskId: DailyTaskId) => {
      const prev = dailyTasksRef.current;
      const next = addDailyTaskProgress(taskId);
      setDailyTasks(next);
      dailyTasksRef.current = next;
      setHighlightedDailyTaskId(taskId);

      const prevTask = prev.tasks.find((t) => t.id === taskId);
      const nextTask = next.tasks.find((t) => t.id === taskId);
      if (prevTask && nextTask && !prevTask.completed && nextTask.completed) {
        toast(`任务完成：${nextTask.title}`);
      }
      if (!prev.allDone && next.allDone) {
        setCelebrateDailyAllDone(true);
        toast("今日任务全部完成，明天继续打卡！", TOAST_HIDE_LONG_MS);
      }
    },
    [toast]
  );

  const wsUrl =
    import.meta.env.VITE_WS_URL ?? `ws://${window.location.hostname}:8765`;

  const onPeerLeft = useCallback(
    (reason?: string) => {
      toastMaybeLong(reason ?? "对方已离开");
      setScreen("home");
    },
    [toastMaybeLong]
  );

  const onConnectionLost = useCallback(() => {
    toast(
      `连接已断开。默认 ${RECONNECT_TTL_SEC} 秒内可用「恢复上一局」；也可先点「连接服务器」。本局座位仍保存在本标签页。`,
      TOAST_HIDE_LONG_MS
    );
  }, [toast]);

  const onPeerDisconnected = useCallback(() => {
    toast("对方暂时断线，棋局保留，可等待其重连。");
  }, [toast]);

  const onPeerReconnected = useCallback(() => {
    toast("对方已回到棋局。");
  }, [toast]);

  const online = useOnlineWs({
    url: wsUrl,
    onServerError: toastMaybeLong,
    onPeerLeft,
    onConnectionLost,
    onPeerDisconnected,
    onPeerReconnected,
  });

  const spectate = useSpectateWs({ url: wsUrl, onServerError: toastMaybeLong });
  const [spectateCode, setSpectateCode] = useState("");
  const spectateAutoStartRef = useRef(false);

  useEffect(() => {
    // URL 直达观战：/ ?spectate=ROOM  或  #spectate=ROOM
    try {
      const url = new URL(window.location.href);
      const q = url.searchParams.get("spectate");
      const h = url.hash.startsWith("#spectate=")
        ? decodeURIComponent(url.hash.slice("#spectate=".length))
        : null;
      const code = (q ?? h)?.trim().toUpperCase().replace(/\s+/g, "") ?? "";
      if (code) {
        setPracticeHint(null);
        setPendingMove(null);
        setSpectateCode(code);
        setScreen("spectate");
        spectateAutoStartRef.current = true;
        refresh();
      }
    } catch {
      /* ignore */
    }
    // 只在首次 mount 解析一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setDailyTasks(getDailyTasksSnapshot());
    setWeeklyReport(getWeeklyReport());
    trackEvent("home_view");
    if (!isOnboardingDone()) {
      trackEvent("onboarding_start");
    }
  }, []);

  const prevScreenRef = useRef<Screen>("home");
  useEffect(() => {
    if (screen === "home" && prevScreenRef.current !== "home") {
      setDailyTasks(getDailyTasksSnapshot());
      setRankProgress(getRankProgress());
      setWeeklyReport(getWeeklyReport());
      setMatchGrowthHistory(loadMatchGrowthHistory());
      setMatchGrowthSummary(null);
      trackEvent("home_view");
    }
    prevScreenRef.current = screen;
  }, [screen]);

  const prevOnlineSnapRef = useRef<GamePublicState | null>(null);
  useEffect(() => {
    if (screen !== "online" || !online.snapshot) {
      prevOnlineSnapRef.current = null;
      return;
    }
    const cur = online.snapshot;
    const prev = prevOnlineSnapRef.current;
    prevOnlineSnapRef.current = cur;
    maybeFeedbackAfterPublicStateChange(prev, cur);
  }, [screen, online.snapshot]);

  const prevSpectateSnapRef = useRef<GamePublicState | null>(null);
  useEffect(() => {
    if (screen !== "spectate" || !spectate.snapshot) {
      prevSpectateSnapRef.current = null;
      setSpectateGuessPending(null);
      return;
    }
    const cur = spectate.snapshot;
    const prev = prevSpectateSnapRef.current;
    prevSpectateSnapRef.current = cur;
    maybeFeedbackAfterPublicStateChange(prev, cur);

    const moveAdvanced =
      !!cur.lastMove &&
      (!prev?.lastMove ||
        prev.lastMove.x !== cur.lastMove.x ||
        prev.lastMove.y !== cur.lastMove.y);
    if (moveAdvanced && spectateGuessPending) {
      const hit =
        spectateGuessPending.x === cur.lastMove!.x &&
        spectateGuessPending.y === cur.lastMove!.y;
      const nextStats: SpectateGuessStats = {
        total: spectateGuessStats.total + 1,
        hit: spectateGuessStats.hit + (hit ? 1 : 0),
      };
      setSpectateGuessStats(nextStats);
      saveSpectateGuessStats(nextStats);
      setSpectateGuessPending(null);
      toast(hit ? "猜中了！" : "这手没猜中，再试一次");
    }
  }, [screen, spectate.snapshot, spectateGuessPending, spectateGuessStats, toast]);

  const prevLocalMatchOverRef = useRef(false);
  useEffect(() => {
    if (screen !== "game") {
      prevLocalMatchOverRef.current = false;
      return;
    }
    const nowOver = sessionRef.current.casualFinished();
    if (nowOver && !prevLocalMatchOverRef.current) {
      addTask("match_finish");
      trackEvent("match_finish", { mode: sessionRef.current.mode, source: "local" });
      if (sessionRef.current.mode === "free_vs_ai") {
        const before = getRankProgress();
        const rankBefore = currentRankName(before.points);
        const result = winnerToResult(sessionRef.current.gameWinner, BLACK);
        if (result) {
          const applied = applyRankResult(result);
          setRankProgress(applied.progress);
          const rankAfter = currentRankName(applied.progress.points);
          setMatchGrowthSummary({
            scope: "local",
            result,
            delta: applied.delta,
            rankBefore,
            rankAfter,
            pointsAfter: applied.progress.points,
            suggestion: suggestionForResult(result),
          });
          setMatchGrowthHistory(
            appendMatchGrowthHistory({
              scope: "local",
              result,
              delta: applied.delta,
              rankBefore,
              rankAfter,
              pointsAfter: applied.progress.points,
              suggestion: suggestionForResult(result),
            })
          );
          const sign = applied.delta >= 0 ? "+" : "";
          toast(
            `段位 ${currentRankName(applied.progress.points)} · 积分 ${sign}${applied.delta}`
          );
        }
      }
    }
    prevLocalMatchOverRef.current = nowOver;
  }, [screen, ver, addTask, toast]);

  const prevOnlineMatchOverRef = useRef(false);
  useEffect(() => {
    if (screen !== "online" || !online.snapshot) {
      prevOnlineMatchOverRef.current = false;
      return;
    }
    const nowOver = online.snapshot.gameOver;
    if (nowOver && !prevOnlineMatchOverRef.current) {
      addTask("match_finish");
      trackEvent("match_finish", { mode: "online", source: "online" });
      if (online.role) {
        const before = getRankProgress();
        const rankBefore = currentRankName(before.points);
        const myColor = roleToColor(online.role);
        const result = winnerToResult(online.snapshot.gameWinner, myColor);
        if (result) {
          const applied = applyRankResult(result);
          setRankProgress(applied.progress);
          const rankAfter = currentRankName(applied.progress.points);
          setMatchGrowthSummary({
            scope: "online",
            result,
            delta: applied.delta,
            rankBefore,
            rankAfter,
            pointsAfter: applied.progress.points,
            suggestion: suggestionForResult(result),
          });
          setMatchGrowthHistory(
            appendMatchGrowthHistory({
              scope: "online",
              result,
              delta: applied.delta,
              rankBefore,
              rankAfter,
              pointsAfter: applied.progress.points,
              suggestion: suggestionForResult(result),
            })
          );
          const sign = applied.delta >= 0 ? "+" : "";
          toast(
            `段位 ${currentRankName(applied.progress.points)} · 积分 ${sign}${applied.delta}`
          );
        }
      }
    }
    prevOnlineMatchOverRef.current = nowOver;
  }, [screen, online.snapshot, online.role, addTask, toast]);

  useEffect(() => {
    if (screen !== "online") return;
    online.connect();
    return () => online.disconnect();
    // 仅依赖稳定的 connect/disconnect；列入整个 online 会不必要地反复重连
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, online.connect, online.disconnect]);

  useEffect(() => {
    if (screen !== "spectate") return;
    return () => spectate.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, spectate.disconnect]);

  useEffect(() => {
    if (screen !== "spectate") return;
    if (!spectateAutoStartRef.current) return;
    if (!spectateCode.trim()) return;
    if (spectate.phase !== "disconnected") return;
    spectateAutoStartRef.current = false;
    spectate.startSpectate(spectateCode);
    // 仅需 phase / startSpectate 触发自动进房；spectate 整对象易变导致重复 start
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, spectate.phase, spectate.startSpectate, spectateCode]);

  const spectate30sDoneRef = useRef(false);
  const spectateTaskDone = dailyTasks.tasks.find((t) => t.id === "spectate_30s")?.completed ?? false;
  useEffect(() => {
    if (screen !== "spectate") {
      spectate30sDoneRef.current = false;
      setSpectateTaskRemainingSec(null);
      return;
    }
    if (spectate.phase !== "watching" || spectate30sDoneRef.current || spectateTaskDone) {
      setSpectateTaskRemainingSec(null);
      return;
    }
    const startAt = Date.now();
    setSpectateTaskRemainingSec(30);
    const timer = window.setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - startAt) / 1000);
      const remain = Math.max(0, 30 - elapsedSec);
      setSpectateTaskRemainingSec(remain);
    }, 1000);
    const doneTimer = window.setTimeout(() => {
      spectate30sDoneRef.current = true;
      setSpectateTaskRemainingSec(null);
      addTask("spectate_30s");
      trackEvent("spectate_stay_30s");
    }, 30_000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(doneTimer);
    };
  }, [screen, spectate.phase, spectateTaskDone, addTask]);

  useEffect(() => {
    if (!highlightedDailyTaskId) return;
    const t = window.setTimeout(() => setHighlightedDailyTaskId(null), 1400);
    return () => window.clearTimeout(t);
  }, [highlightedDailyTaskId]);

  useEffect(() => {
    if (!celebrateDailyAllDone) return;
    const t = window.setTimeout(() => setCelebrateDailyAllDone(false), 1800);
    return () => window.clearTimeout(t);
  }, [celebrateDailyAllDone]);

  const onSound = (v: boolean) => {
    setSoundEnabled(v);
    setPrefs((p) => ({ ...p, sound: v }));
  };
  const onHaptics = (v: boolean) => {
    setHapticsEnabled(v);
    setPrefs((p) => ({ ...p, haptics: v }));
  };
  const onConfirmMove = (v: boolean) => {
    setConfirmMoveEnabled(v);
    setPrefs((p) => ({ ...p, confirm: v }));
    if (!v) setPendingMove(null);
  };

  const session = sessionRef.current;
  const confirmMoveActive =
    prefs.confirm && session.mode === "practice_capture";

  const startPracticeAt = useCallback(
    (index: number) => {
      setPracticeHint(null);
      setPendingMove(null);
      setPracticeHintUses(0);
      setPracticeWinStars(null);
      const g = new GameSession(9, "practice_capture");
      g.loadPractice(PRACTICE_LEVELS[index]!, index);
      sessionRef.current = g;
      setScreen("game");
      refresh();
    },
    [refresh]
  );

  useEffect(() => {
    if (screen !== "game") return;
    const s = sessionRef.current;
    if (s.casualFinished()) return;
    if (s.mode !== "free_vs_ai" || s.toPlay !== WHITE) return;

    let cancelled = false;
    const id = window.setTimeout(() => {
      if (cancelled) return;
      const r = sessionRef.current.playAiWhite();
      if (r?.ok) feedbackAfterMove(r.captures);
      refresh();
    }, AI_THINK_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [screen, ver, refresh]);

  const handleCellClick = (cx: number, cy: number) => {
    const s = sessionRef.current;
    const sz = s.size;
    const b = s.board;
    if (!s.isHumanTurn()) {
      if (s.mode === "free_vs_ai" && s.toPlay === WHITE) toast("请等电脑下完");
      return;
    }
    const idx = cy * sz + cx;
    if (b[idx] !== EMPTY) {
      toast("这里已有棋子");
      setPendingMove(null);
      refresh();
      return;
    }

    if (confirmMoveActive) {
      if (pendingMove === null || pendingMove.x !== cx || pendingMove.y !== cy) {
        setPendingMove({ x: cx, y: cy });
        setPracticeHint(null);
        refresh();
        return;
      }
      setPendingMove(null);
    }

    const res = s.play(cx, cy);
    if (!res.ok) {
      toast(res.reason);
      setPendingMove(null);
      refresh();
      return;
    }
    feedbackAfterMove(res.captures);
    setPracticeHint(null);
    if (s.mode === "practice_capture" && s.practiceWon()) {
      if (s.practiceLevelId) {
        recordPracticeCleared(s.practiceLevelId);
        const stars = calcPracticeStars(
          s.practiceTargetCaptures,
          s.practiceBlackMoves,
          practiceHintUses
        );
        recordPracticeStars(s.practiceLevelId, stars);
        setPracticeStars(getAllPracticeStars());
        setPracticeWinStars(stars);
      }
      addTask("practice_clear");
      trackEvent("practice_clear", {
        levelId: s.practiceLevelId || "unknown",
        moves: s.practiceBlackMoves,
      });
      feedbackPracticeClear();
      toast("过关！可以返回选下一关。");
    }
    refresh();
  };

  const goHome = () => {
    setPracticeHint(null);
    setPendingMove(null);
    setScreen("home");
    refresh();
  };

  const handleOnlineCell = (x: number, y: number) => {
    const snap = online.snapshot;
    const r = online.role;
    if (!snap || !r || snap.gameOver) return;
    const my = roleToColor(r);
    if (snap.toPlay !== my) {
      toast("现在不是您的回合");
      return;
    }
    const idx = y * snap.size + x;
    if (snap.board[idx] !== EMPTY) {
      toast("这里已有棋子");
      return;
    }
    online.sendMove(x, y);
  };

  const handleSpectateGuessCell = (x: number, y: number) => {
    const snap = spectate.snapshot;
    if (!snap || snap.gameOver) return;
    const idx = y * snap.size + x;
    if (snap.board[idx] !== EMPTY) return;
    setSpectateGuessPending({ x, y });
    toast(`已猜测 ${x + 1},${y + 1}，等待下一手揭晓`);
  };

  const exportFullReview = useCallback(async () => {
    const resultText = (r: "win" | "draw" | "loss") =>
      r === "win" ? "胜" : r === "draw" ? "和" : "负";
    const timeText = (ts: number) => {
      const d = new Date(ts);
      const m = `${d.getMonth() + 1}`.padStart(2, "0");
      const day = `${d.getDate()}`.padStart(2, "0");
      const h = `${d.getHours()}`.padStart(2, "0");
      const min = `${d.getMinutes()}`.padStart(2, "0");
      return `${m}/${day} ${h}:${min}`;
    };
    const historyLines = matchGrowthHistory.map((it) => {
      const delta = `${it.delta >= 0 ? "+" : ""}${it.delta}`;
      return `${timeText(it.ts)} | ${it.scope === "online" ? "在线" : "本地"} | ${resultText(
        it.result
      )} | 积分 ${delta} | ${it.rankBefore}->${it.rankAfter} | 当前积分 ${it.pointsAfter}`;
    });
    const text =
      `整包复盘导出\n` +
      `\n[家长周报] 近7天 ${weeklyReport.rangeLabel}\n` +
      `活跃天数：${weeklyReport.activeDays} 天\n` +
      `练习通关：${weeklyReport.practiceClears} 次\n` +
      `提示使用：${weeklyReport.practiceHints} 次\n` +
      `完成对局：${weeklyReport.matches} 局\n` +
      `观战次数：${weeklyReport.spectates} 次\n` +
      `分享互动：${weeklyReport.shares} 次\n` +
      `建议：${weeklyReport.suggestion}\n` +
      `\n[最近10局成长历史]\n` +
      (historyLines.length ? historyLines.join("\n") : "暂无记录");
    try {
      await navigator.clipboard.writeText(text);
      toast("已复制整包复盘文本");
    } catch {
      try {
        window.prompt("复制整包复盘（手动复制）", text);
      } catch {
        /* ignore */
      }
    }
  }, [matchGrowthHistory, weeklyReport, toast]);

  const exportFullReviewMarkdown = useCallback(async () => {
    const resultText = (r: "win" | "draw" | "loss") =>
      r === "win" ? "胜" : r === "draw" ? "和" : "负";
    const timeText = (ts: number) => {
      const d = new Date(ts);
      const m = `${d.getMonth() + 1}`.padStart(2, "0");
      const day = `${d.getDate()}`.padStart(2, "0");
      const h = `${d.getHours()}`.padStart(2, "0");
      const min = `${d.getMinutes()}`.padStart(2, "0");
      return `${m}/${day} ${h}:${min}`;
    };
    const historyLines = matchGrowthHistory.map((it) => {
      const delta = `${it.delta >= 0 ? "+" : ""}${it.delta}`;
      return `- ${timeText(it.ts)} | ${it.scope === "online" ? "在线" : "本地"} | ${resultText(
        it.result
      )} | 积分 ${delta} | ${it.rankBefore}->${it.rankAfter} | 当前积分 ${it.pointsAfter}`;
    });
    const text =
      `## 家长复盘（近7天 ${weeklyReport.rangeLabel}）\n\n` +
      `### 周报摘要\n` +
      `- 活跃天数：${weeklyReport.activeDays} 天\n` +
      `- 练习通关：${weeklyReport.practiceClears} 次\n` +
      `- 提示使用：${weeklyReport.practiceHints} 次\n` +
      `- 完成对局：${weeklyReport.matches} 局\n` +
      `- 观战次数：${weeklyReport.spectates} 次\n` +
      `- 分享互动：${weeklyReport.shares} 次\n` +
      `- 建议：${weeklyReport.suggestion}\n\n` +
      `### 最近10局成长历史\n` +
      (historyLines.length ? historyLines.join("\n") : "- 暂无记录");
    try {
      await navigator.clipboard.writeText(text);
      toast("已复制 Markdown 复盘");
    } catch {
      try {
        window.prompt("复制 Markdown 复盘（手动复制）", text);
      } catch {
        /* ignore */
      }
    }
  }, [matchGrowthHistory, weeklyReport, toast]);

  return (
    <>
      <div
        className={`toast${toastPayload ? " show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastPayload?.message ?? ""}
      </div>
      {screen === "home" && showOnboarding ? (
        <OnboardingModal
          onSkip={() => {
            markOnboardingDone();
            setShowOnboarding(false);
            trackEvent("onboarding_skip");
          }}
          onFinish={() => {
            markOnboardingDone();
            setShowOnboarding(false);
            trackEvent("onboarding_finish");
            startPracticeAt(0);
          }}
        />
      ) : null}

      {screen === "home" ? (
        <HomeView
          dailyTasks={dailyTasks}
          highlightedDailyTaskId={highlightedDailyTaskId}
          celebrateDailyAllDone={celebrateDailyAllDone}
          practiceStars={practiceStars}
          rankProgress={rankProgress}
          weeklyReport={weeklyReport}
          matchGrowthHistory={matchGrowthHistory}
          onClearMatchGrowthHistory={() => {
            clearMatchGrowthHistory();
            setMatchGrowthHistory(loadMatchGrowthHistory());
            toast("已清空成长历史");
          }}
          onExportFullReview={exportFullReview}
          onExportFullReviewMarkdown={exportFullReviewMarkdown}
          showAnalyticsDebug={showAnalyticsDebug}
          sound={prefs.sound}
          haptics={prefs.haptics}
          confirmMove={prefs.confirm}
          onSound={onSound}
          onHaptics={onHaptics}
          onConfirmMove={onConfirmMove}
          onFree={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setMatchGrowthSummary(null);
            sessionRef.current = new GameSession(9, "free");
            sessionRef.current.reset();
            setScreen("game");
            refresh();
          }}
          onAiGentle={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setMatchGrowthSummary(null);
            const g = new GameSession(9, "free_vs_ai");
            g.aiDifficulty = "gentle";
            g.reset();
            sessionRef.current = g;
            setScreen("game");
            refresh();
          }}
          onAiNormal={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setMatchGrowthSummary(null);
            const g = new GameSession(9, "free_vs_ai");
            g.aiDifficulty = "normal";
            g.reset();
            sessionRef.current = g;
            setScreen("game");
            refresh();
          }}
          onContinuePractice={() => {
            const allCleared = PRACTICE_LEVELS.every((l) => isPracticeCleared(l.id));
            const idx = firstUnclearedPracticeIndex(PRACTICE_LEVELS);
            if (allCleared) toast("已全部通关，从第一关再玩一次");
            startPracticeAt(idx);
          }}
          onPracticeLevel={(i) => {
            startPracticeAt(i);
          }}
          onClearLevel={(id) => {
            const title = PRACTICE_LEVELS.find((l) => l.id === id)?.title ?? id;
            clearPracticeLevel(id);
            clearPracticeStarsLevel(id);
            setPracticeStars(getAllPracticeStars());
            toast(`已取消「${title}」的通关标记`);
            refresh();
          }}
          onClearProgress={() => {
            if (
              !window.confirm(
                "确定清空所有吃子练习的通关记录？\n本操作不可撤销，仅影响本设备。"
              )
            ) {
              return;
            }
            clearPracticeProgress();
            clearPracticeStars();
            setPracticeStars(getAllPracticeStars());
            toast("已清空通关记录");
            refresh();
          }}
          onOnline={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setMatchGrowthSummary(null);
            setScreen("online");
            refresh();
          }}
          onSpectate={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setSpectateCode("");
            setScreen("spectate");
            refresh();
          }}
        />
      ) : screen === "spectate" ? (
        spectate.phase === "watching" && spectate.snapshot && spectate.roomId ? (
          <OnlineSpectateView
            state={spectate.snapshot}
            roomId={spectate.roomId}
            spectateTaskRemainingSec={spectateTaskRemainingSec}
            guessPending={spectateGuessPending}
            guessStats={spectateGuessStats}
            onGuessCell={handleSpectateGuessCell}
            onClearGuessStats={() => {
              clearSpectateGuessStats();
              setSpectateGuessStats(loadSpectateGuessStats());
              setSpectateGuessPending(null);
              toast("已清空猜点统计");
            }}
            sound={prefs.sound}
            haptics={prefs.haptics}
            confirmMove={prefs.confirm}
            onSound={onSound}
            onHaptics={onHaptics}
            onConfirmMove={onConfirmMove}
            onBack={() => {
              setScreen("home");
            }}
          />
        ) : (
          <OnlineSpectateLobbyView
            phase={spectate.phase}
            spectateCode={spectateCode}
            onSpectateCodeChange={setSpectateCode}
            wsUrl={wsUrl}
            sound={prefs.sound}
            haptics={prefs.haptics}
            confirmMove={prefs.confirm}
            onSound={onSound}
            onHaptics={onHaptics}
            onConfirmMove={onConfirmMove}
            onStartSpectate={() => spectate.startSpectate(spectateCode)}
            onBack={() => {
              setScreen("home");
            }}
          />
        )
      ) : screen === "online" ? (
        online.phase === "in_match" &&
        online.snapshot &&
        online.role &&
        online.roomId ? (
          <OnlineGameView
            state={online.snapshot}
            role={online.role}
            roomId={online.roomId}
            growthSummary={matchGrowthSummary}
            sound={prefs.sound}
            haptics={prefs.haptics}
            confirmMove={prefs.confirm}
            onSound={onSound}
            onHaptics={onHaptics}
            onConfirmMove={onConfirmMove}
            onBack={() => {
              setScreen("home");
            }}
            onPass={() => {
              online.sendPass();
              toast("已停一手");
            }}
            onCellClick={handleOnlineCell}
          />
        ) : (
          <OnlineLobbyView
            phase={online.phase}
            roomId={online.roomId}
            wsUrl={wsUrl}
            hasSavedSeat={hasSavedOnlineSeat()}
            sound={prefs.sound}
            haptics={prefs.haptics}
            confirmMove={prefs.confirm}
            onSound={onSound}
            onHaptics={onHaptics}
            onConfirmMove={onConfirmMove}
            onReconnect={() => online.connect()}
            onResumeSeat={() => online.reconnectWithSavedSeat()}
            onForgetSeat={() => {
              clearOnlineSeat();
              toast("已清除本机座位记录");
              refresh();
            }}
            onCreateRoom={online.createRoom}
            onJoinRoom={online.joinRoom}
            onBack={() => {
              setScreen("home");
            }}
          />
        )
      ) : (
        <GameView
          session={sessionRef.current}
          sound={prefs.sound}
          haptics={prefs.haptics}
          confirmMove={prefs.confirm}
          onSound={onSound}
          onHaptics={onHaptics}
          onConfirmMove={onConfirmMove}
          practiceHint={practiceHint}
          pendingMove={pendingMove}
          confirmMoveActive={confirmMoveActive}
          practiceWinStars={practiceWinStars}
          growthSummary={matchGrowthSummary}
          onBack={goHome}
          onUndo={() => {
            if (!sessionRef.current.canUndo()) return;
            setPracticeHint(null);
            setPendingMove(null);
            sessionRef.current.undo();
            refresh();
          }}
          onPass={() => {
            setPracticeHint(null);
            setPendingMove(null);
            const s = sessionRef.current;
            s.pass();
            toast(
              s.mode === "free_vs_ai" ? "已停一手，电脑下" : "已停一手，轮到对方"
            );
            refresh();
          }}
          onRestartPractice={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setPracticeHintUses(0);
            setPracticeWinStars(null);
            sessionRef.current.restartPractice();
            refresh();
          }}
          onHintPractice={() => {
            const h = sessionRef.current.getPracticeCaptureHint();
            if (!h) {
              toast("当前没有可下的点。");
              return;
            }
            trackEvent("practice_hint_click");
            setPracticeHintUses((v) => v + 1);
            setPracticeHint({ x: h[0], y: h[1] });
            setPendingMove(null);
            refresh();
          }}
          onNextLevel={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setPracticeHintUses(0);
            setPracticeWinStars(null);
            const s = sessionRef.current;
            const next = s.practiceLevelIndex + 1;
            if (next >= 0 && next < PRACTICE_LEVELS.length) {
              s.loadPractice(PRACTICE_LEVELS[next]!, next);
              refresh();
            }
          }}
          onRestartWon={() => {
            setPracticeHint(null);
            setPendingMove(null);
            setPracticeHintUses(0);
            setPracticeWinStars(null);
            sessionRef.current.restartPractice();
            refresh();
          }}
          onRematchCasual={() => {
            const s = sessionRef.current;
            const mode = s.mode;
            const diff = s.aiDifficulty;
            setPracticeHint(null);
            setPendingMove(null);
            setMatchGrowthSummary(null);
            const g = new GameSession(9, mode);
            if (mode === "free_vs_ai") g.aiDifficulty = diff;
            g.reset();
            sessionRef.current = g;
            refresh();
          }}
          onCellClick={handleCellClick}
        />
      )}
    </>
  );
}

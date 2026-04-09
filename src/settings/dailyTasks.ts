export type DailyTaskId = "practice_clear" | "match_finish" | "spectate_30s";

export type DailyTaskProgress = {
  id: DailyTaskId;
  title: string;
  done: number;
  target: number;
  completed: boolean;
};

type StoredDailyTasks = {
  dayKey: string;
  streak: number;
  lastActiveDayKey: string;
  progress: Record<DailyTaskId, number>;
};

const KEY = "gogogo-daily-tasks-v1";

const TASK_META: Record<DailyTaskId, { title: string; target: number }> = {
  practice_clear: { title: "完成练习关卡 2 次", target: 2 },
  match_finish: { title: "完成对局 1 局（人机/在线）", target: 1 },
  spectate_30s: { title: "观战累计停留 30 秒", target: 1 },
};

function dayKeyOf(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function prevDayKey(dayKey: string): string {
  const d = new Date(`${dayKey}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return dayKeyOf(d);
}

function emptyProgress(): Record<DailyTaskId, number> {
  return {
    practice_clear: 0,
    match_finish: 0,
    spectate_30s: 0,
  };
}

function safeParse(): StoredDailyTasks | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<StoredDailyTasks>;
    if (!data || typeof data !== "object") return null;
    if (typeof data.dayKey !== "string") return null;
    if (typeof data.streak !== "number") return null;
    if (typeof data.lastActiveDayKey !== "string") return null;
    const p = data.progress;
    if (!p || typeof p !== "object") return null;
    return {
      dayKey: data.dayKey,
      streak: Math.max(0, Math.floor(data.streak)),
      lastActiveDayKey: data.lastActiveDayKey,
      progress: {
        practice_clear: Number((p as Record<string, unknown>).practice_clear) || 0,
        match_finish: Number((p as Record<string, unknown>).match_finish) || 0,
        spectate_30s: Number((p as Record<string, unknown>).spectate_30s) || 0,
      },
    };
  } catch {
    return null;
  }
}

function save(state: StoredDailyTasks): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function normalizeTodayState(now = new Date()): StoredDailyTasks {
  const today = dayKeyOf(now);
  const old = safeParse();
  if (!old) {
    const created: StoredDailyTasks = {
      dayKey: today,
      streak: 1,
      lastActiveDayKey: today,
      progress: emptyProgress(),
    };
    save(created);
    return created;
  }
  if (old.dayKey === today) return old;

  const yesterday = prevDayKey(today);
  const streak = old.lastActiveDayKey === yesterday ? old.streak + 1 : 1;
  const next: StoredDailyTasks = {
    dayKey: today,
    streak,
    lastActiveDayKey: today,
    progress: emptyProgress(),
  };
  save(next);
  return next;
}

export type DailyTasksSnapshot = {
  dayKey: string;
  streak: number;
  tasks: DailyTaskProgress[];
  allDone: boolean;
};

export function getDailyTasksSnapshot(now = new Date()): DailyTasksSnapshot {
  const s = normalizeTodayState(now);
  const tasks: DailyTaskProgress[] = (Object.keys(TASK_META) as DailyTaskId[]).map((id) => {
    const target = TASK_META[id].target;
    const done = Math.max(0, Math.min(target, s.progress[id] || 0));
    return {
      id,
      title: TASK_META[id].title,
      done,
      target,
      completed: done >= target,
    };
  });
  return {
    dayKey: s.dayKey,
    streak: s.streak,
    tasks,
    allDone: tasks.every((t) => t.completed),
  };
}

export function addDailyTaskProgress(taskId: DailyTaskId, amount = 1): DailyTasksSnapshot {
  const s = normalizeTodayState();
  const target = TASK_META[taskId].target;
  const cur = Math.max(0, s.progress[taskId] || 0);
  s.progress[taskId] = Math.min(target, cur + Math.max(0, Math.floor(amount)));
  s.lastActiveDayKey = s.dayKey;
  save(s);
  return getDailyTasksSnapshot();
}

const KEY = "gogogo-practice-cleared";

function readIds(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return new Set();
    const a = JSON.parse(raw) as unknown;
    if (!Array.isArray(a)) return new Set();
    return new Set(a.filter((x): x is string => typeof x === "string"));
  } catch {
    return new Set();
  }
}

function writeIds(s: Set<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* 隐私模式等 */
  }
}

export function isPracticeCleared(levelId: string): boolean {
  return readIds().has(levelId);
}

export function recordPracticeCleared(levelId: string): void {
  const s = readIds();
  s.add(levelId);
  writeIds(s);
}

/** 清空全部通关记录（家长重置 / 测试用） */
export function clearPracticeProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* 同上 */
  }
}

/** 取消某一关的通关标记（保留其它关） */
export function clearPracticeLevel(levelId: string): void {
  const s = readIds();
  if (!s.has(levelId)) return;
  s.delete(levelId);
  writeIds(s);
}

/** 在已知关卡列表内统计已通关数（忽略旧版本遗留 id） */
export function countClearedInList(levelIds: readonly string[]): number {
  const s = readIds();
  return levelIds.filter((id) => s.has(id)).length;
}

/** 第一个未通关关的下标；若全部已通关则返回 0（方便从第一关重玩） */
export function firstUnclearedPracticeIndex(
  levels: readonly { id: string }[]
): number {
  for (let i = 0; i < levels.length; i++) {
    if (!isPracticeCleared(levels[i]!.id)) return i;
  }
  return 0;
}

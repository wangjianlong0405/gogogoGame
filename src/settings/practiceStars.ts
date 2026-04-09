export type StarValue = 1 | 2 | 3;

const KEY = "gogogo-practice-stars-v1";

function readStars(): Record<string, StarValue> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, StarValue> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = Number(v);
      if (n === 1 || n === 2 || n === 3) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

function writeStars(stars: Record<string, StarValue>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stars));
  } catch {
    /* ignore */
  }
}

export function getAllPracticeStars(): Record<string, StarValue> {
  return readStars();
}

export function getPracticeStars(levelId: string): StarValue | 0 {
  return readStars()[levelId] ?? 0;
}

export function clearPracticeStars(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function clearPracticeStarsLevel(levelId: string): void {
  const stars = readStars();
  if (!stars[levelId]) return;
  delete stars[levelId];
  writeStars(stars);
}

export function recordPracticeStars(levelId: string, stars: StarValue): StarValue {
  const all = readStars();
  const prev = all[levelId] ?? 0;
  const next = Math.max(prev, stars) as StarValue;
  all[levelId] = next;
  writeStars(all);
  return next;
}

/** 练习关星级：少提示、少步数优先 */
export function calcPracticeStars(
  targetCaptures: number,
  moves: number,
  hintUses: number
): StarValue {
  const target = Math.max(1, Math.floor(targetCaptures));
  const safeMoves = Math.max(0, Math.floor(moves));
  const safeHints = Math.max(0, Math.floor(hintUses));
  if (safeHints === 0 && safeMoves <= target * 2) return 3;
  if (safeHints <= 1 && safeMoves <= target * 3) return 2;
  return 1;
}

export function starsToText(stars: number): string {
  const n = Math.max(0, Math.min(3, Math.floor(stars)));
  return `${"★".repeat(n)}${"☆".repeat(3 - n)}`;
}

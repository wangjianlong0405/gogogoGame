/**
 * Toast 时长与「长文案」判定（可选 VITE_ 覆盖，便于部署调参）。
 */

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw == null || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

const TOAST_SHORT_MIN = 800;
const TOAST_SHORT_MAX = 8000;
const TOAST_LONG_MIN = 2000;
const TOAST_LONG_MAX = 30_000;
/** 短时长应至少比长时长小这么多，避免误配后「长提示比短还短」 */
const TOAST_SHORT_LONG_GAP_MS = 400;

const rawShort = parsePositiveInt(
  import.meta.env.VITE_TOAST_SHORT_MS,
  2200,
  TOAST_SHORT_MIN,
  TOAST_SHORT_MAX
);
const rawLong = parsePositiveInt(
  import.meta.env.VITE_TOAST_LONG_MS,
  5200,
  TOAST_LONG_MIN,
  TOAST_LONG_MAX
);

let shortMs = rawShort;
let longMs = rawLong;
if (shortMs >= longMs) {
  shortMs = Math.max(TOAST_SHORT_MIN, longMs - TOAST_SHORT_LONG_GAP_MS);
}
if (longMs <= shortMs) {
  longMs = Math.min(TOAST_LONG_MAX, shortMs + TOAST_SHORT_LONG_GAP_MS);
}

/** 一般 toast 停留毫秒数（已与长时长校正，避免颠倒） */
export const TOAST_HIDE_SHORT_MS = shortMs;

/** 较长 toast 展示毫秒数（已与短时长校正） */
export const TOAST_HIDE_LONG_MS = longMs;

/**
 * 文案超过此字符数（UTF-16 长度）时用 TOAST_HIDE_LONG_MS；
 * 用于服务端错误与对方离开原因等。
 */
export const TOAST_LONG_TEXT_MIN_CHARS = parsePositiveInt(
  import.meta.env.VITE_TOAST_LONG_TEXT_MIN_CHARS,
  36,
  8,
  200
);

import { BLACK, EMPTY, WHITE, type Color, opponent } from "./types";

export const DEFAULT_SIZE = 9;

function idx(size: number, x: number, y: number): number {
  return y * size + x;
}

function neighbors(x: number, y: number, size: number): [number, number][] {
  const out: [number, number][] = [];
  if (x > 0) out.push([x - 1, y]);
  if (x < size - 1) out.push([x + 1, y]);
  if (y > 0) out.push([x, y - 1]);
  if (y < size - 1) out.push([x, y + 1]);
  return out;
}

function getGroup(
  board: Uint8Array,
  size: number,
  sx: number,
  sy: number
): Set<number> {
  const start = idx(size, sx, sy);
  const color = board[start];
  if (color === EMPTY) return new Set();

  const stack = [start];
  const seen = new Set<number>([start]);

  while (stack.length) {
    const cur = stack.pop()!;
    const cx = cur % size;
    const cy = (cur / size) | 0;
    for (const [nx, ny] of neighbors(cx, cy, size)) {
      const ni = idx(size, nx, ny);
      if (board[ni] !== color || seen.has(ni)) continue;
      seen.add(ni);
      stack.push(ni);
    }
  }
  return seen;
}

function countLiberties(
  board: Uint8Array,
  size: number,
  group: Set<number>
): number {
  const libs = new Set<number>();
  for (const p of group) {
    const x = p % size;
    const y = (p / size) | 0;
    for (const [nx, ny] of neighbors(x, y, size)) {
      const ni = idx(size, nx, ny);
      if (board[ni] === EMPTY) libs.add(ni);
    }
  }
  return libs.size;
}

export function boardsEqual(a: Uint8Array, b: Uint8Array, size: number): boolean {
  const n = size * size;
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
  return true;
}

export type PlayResult =
  | { ok: true; board: Uint8Array; captures: number }
  | { ok: false; reason: string };

/** 打劫：落子后局面不可与「上上手」局面相同（简化打劫规则） */
export function tryPlay(
  board: Uint8Array,
  size: number,
  x: number,
  y: number,
  color: Color,
  historyForKo: Uint8Array[]
): PlayResult {
  if (x < 0 || x >= size || y < 0 || y >= size) {
    return { ok: false, reason: "点在棋盘外" };
  }
  const i = idx(size, x, y);
  if (board[i] !== EMPTY) return { ok: false, reason: "这里已经有棋子了" };

  const next = new Uint8Array(board);
  next[i] = color;
  const opp = opponent(color);
  let captures = 0;

  for (const [nx, ny] of neighbors(x, y, size)) {
    const ni = idx(size, nx, ny);
    if (next[ni] !== opp) continue;
    const g = getGroup(next, size, nx, ny);
    if (countLiberties(next, size, g) === 0) {
      for (const p of g) {
        next[p] = EMPTY;
        captures++;
      }
    }
  }

  const myGroup = getGroup(next, size, x, y);
  if (countLiberties(next, size, myGroup) === 0) {
    return { ok: false, reason: "没有气，不能下在这里" };
  }

  if (historyForKo.length >= 2) {
    const ref = historyForKo[historyForKo.length - 2];
    if (boardsEqual(next, ref, size)) {
      return { ok: false, reason: "打劫，需要先在其他地方应一手" };
    }
  }

  return { ok: true, board: next, captures };
}

/** 枚举当前局面下某方所有合法点（用于 AI 等） */
export function listLegalMoves(
  board: Uint8Array,
  size: number,
  color: Color,
  historyForKo: Uint8Array[]
): [number, number][] {
  const out: [number, number][] = [];
  const n = size * size;
  for (let i = 0; i < n; i++) {
    if (board[i] !== EMPTY) continue;
    const x = i % size;
    const y = (i / size) | 0;
    const r = tryPlay(board, size, x, y, color, historyForKo);
    if (r.ok) out.push([x, y]);
  }
  return out;
}

/**
 * 吃子练习用：优先选「提子数最多」的合法点（并列随机）；
 * 若尚不能提子，则随机选「与白棋相邻」的合法点（收气）；否则随机合法点。
 */
export function bestCaptureHint(
  board: Uint8Array,
  size: number,
  historyForKo: Uint8Array[]
): [number, number] | null {
  const moves = listLegalMoves(board, size, BLACK, historyForKo);
  if (moves.length === 0) return null;

  let bestCap = -1;
  const best: [number, number][] = [];
  for (const [x, y] of moves) {
    const r = tryPlay(board, size, x, y, BLACK, historyForKo);
    if (!r.ok) continue;
    if (r.captures > bestCap) {
      bestCap = r.captures;
      best.length = 0;
      best.push([x, y]);
    } else if (r.captures === bestCap) {
      best.push([x, y]);
    }
  }
  if (bestCap > 0) return best[Math.floor(Math.random() * best.length)]!;

  /** 尚无提子：提示一手「与白棋相邻」的合法点（收气准备），否则任意合法点 */
  const contactWhite: [number, number][] = [];
  for (const [x, y] of moves) {
    let touches = false;
    for (const [nx, ny] of neighbors(x, y, size)) {
      if (board[idx(size, nx, ny)] === WHITE) {
        touches = true;
        break;
      }
    }
    if (touches) contactWhite.push([x, y]);
  }
  const pool = contactWhite.length ? contactWhite : moves;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function emptyBoard(size: number): Uint8Array {
  return new Uint8Array(size * size);
}

export function stoneAt(board: Uint8Array, size: number, x: number, y: number) {
  return board[idx(size, x, y)];
}

export { getGroup, countLiberties, neighbors, idx };

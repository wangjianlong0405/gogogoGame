/**
 * 标准围棋星位（0-based 交叉点坐标）。
 * 已列出路数用赛制常见坐标；其余奇数路数用对称启发式（大棋盘且 (n-1) 可被 6 整除时用九宫星）。
 */

export type HoshiPoint = { x: number; y: number };

function hoshiNineOnGrid(t: [number, number, number]): HoshiPoint[] {
  const [a, b, c] = t;
  const out: HoshiPoint[] = [];
  for (const x of [a, b, c]) {
    for (const y of [a, b, c]) {
      out.push({ x, y });
    }
  }
  return out;
}

function hoshiFiveByInset(size: number, inset: number): HoshiPoint[] {
  const hi = size - 1 - inset;
  const mid = (size - 1) / 2;
  if (inset > mid) return [];
  if (inset === mid) return [{ x: mid, y: mid }];
  return [
    { x: inset, y: inset },
    { x: inset, y: hi },
    { x: hi, y: inset },
    { x: hi, y: hi },
    { x: mid, y: mid },
  ];
}

export function hoshiIntersections(size: number): HoshiPoint[] {
  switch (size) {
    case 7:
      return [
        { x: 2, y: 2 },
        { x: 2, y: 4 },
        { x: 4, y: 2 },
        { x: 4, y: 4 },
        { x: 3, y: 3 },
      ];
    case 9:
      return [
        { x: 2, y: 2 },
        { x: 2, y: 6 },
        { x: 6, y: 2 },
        { x: 6, y: 6 },
        { x: 4, y: 4 },
      ];
    case 11:
      return [
        { x: 2, y: 2 },
        { x: 2, y: 8 },
        { x: 8, y: 2 },
        { x: 8, y: 8 },
        { x: 5, y: 5 },
      ];
    case 13:
      return [
        { x: 3, y: 3 },
        { x: 3, y: 9 },
        { x: 9, y: 3 },
        { x: 9, y: 9 },
        { x: 6, y: 6 },
      ];
    case 15:
      /* 第三路 · 第十二路（1-based 3 / 13）与天元 */
      return [
        { x: 2, y: 2 },
        { x: 2, y: 12 },
        { x: 12, y: 2 },
        { x: 12, y: 12 },
        { x: 7, y: 7 },
      ];
    case 17:
      /* 1-based 线 4 / 9 / 14 → 0-based 3 / 8 / 13，共 9 星 */
      return hoshiNineOnGrid([3, 8, 13]);
    case 19:
      return hoshiNineOnGrid([3, 9, 15]);
    default: {
      if (size < 5 || size % 2 === 0) return [];
      /* 与 19 路同类：0-based 行列为 step, 3·step, 5·step，三三共九星 */
      if (size >= 19 && (size - 1) % 6 === 0) {
        const step = (size - 1) / 6;
        return hoshiNineOnGrid([step, 3 * step, 5 * step]);
      }
      return hoshiFiveByInset(size, Math.floor((size - 1) / 4));
    }
  }
}

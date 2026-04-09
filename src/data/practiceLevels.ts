import { BLACK, WHITE } from "../go/types";

export type PracticeLevelDef = {
  id: string;
  title: string;
  /** 悬停/读屏用短说明（与棋盘上目标一致） */
  hint: string;
  /** 黑棋累计提子数达到即过关 */
  targetCaptures: number;
  stones: { x: number; y: number; color: typeof BLACK | typeof WHITE }[];
};

/** 9 路吃子练习关卡（坐标 0–8；关卡数量见数组长度） */
export const PRACTICE_LEVELS: PracticeLevelDef[] = [
  {
    id: "p1",
    title: "第一关 · 一口提",
    hint: "白棋只剩一口气，下在能提掉它的点。",
    targetCaptures: 1,
    stones: [
      { x: 4, y: 4, color: WHITE },
      { x: 3, y: 4, color: BLACK },
      { x: 5, y: 4, color: BLACK },
      { x: 4, y: 3, color: BLACK },
    ],
  },
  {
    id: "p2",
    title: "第二关 · 一提两子",
    hint: "一手棋同时提掉两块白棋。",
    targetCaptures: 2,
    stones: [
      { x: 4, y: 4, color: WHITE },
      { x: 4, y: 5, color: WHITE },
      { x: 3, y: 4, color: BLACK },
      { x: 5, y: 4, color: BLACK },
      { x: 4, y: 3, color: BLACK },
      { x: 3, y: 5, color: BLACK },
      { x: 5, y: 5, color: BLACK },
    ],
  },
  {
    id: "p3",
    title: "第三关 · 一提三子",
    hint: "三颗白子连成一串，找能一口提光的位置。",
    targetCaptures: 3,
    stones: [
      { x: 4, y: 2, color: WHITE },
      { x: 4, y: 3, color: WHITE },
      { x: 4, y: 4, color: WHITE },
      { x: 3, y: 2, color: BLACK },
      { x: 5, y: 2, color: BLACK },
      { x: 3, y: 3, color: BLACK },
      { x: 5, y: 3, color: BLACK },
      { x: 3, y: 4, color: BLACK },
      { x: 5, y: 4, color: BLACK },
      { x: 4, y: 1, color: BLACK },
    ],
  },
  {
    id: "p4",
    title: "第四关 · 连提两子",
    hint: "左右各有一块白棋，分两手提完；先左先右都可以。",
    targetCaptures: 2,
    stones: [
      { x: 2, y: 4, color: WHITE },
      { x: 1, y: 4, color: BLACK },
      { x: 3, y: 4, color: BLACK },
      { x: 2, y: 3, color: BLACK },
      { x: 6, y: 4, color: WHITE },
      { x: 5, y: 4, color: BLACK },
      { x: 7, y: 4, color: BLACK },
      { x: 6, y: 3, color: BLACK },
    ],
  },
  {
    id: "p5",
    title: "第五关 · 角上一口气",
    hint: "角上气最少，堵住白棋最后一口气。",
    targetCaptures: 1,
    stones: [
      { x: 7, y: 7, color: WHITE },
      { x: 6, y: 7, color: BLACK },
      { x: 8, y: 7, color: BLACK },
      { x: 7, y: 6, color: BLACK },
    ],
  },
  {
    id: "p6",
    title: "第六关 · 边线一口气",
    hint: "贴在底边的白棋，从棋盘内侧提掉。",
    targetCaptures: 1,
    stones: [
      { x: 4, y: 0, color: WHITE },
      { x: 3, y: 0, color: BLACK },
      { x: 5, y: 0, color: BLACK },
    ],
  },
  {
    id: "p7",
    title: "第七关 · 侧翼一口气",
    hint: "侧翼弱棋，堵住最后一口气。",
    targetCaptures: 1,
    stones: [
      { x: 2, y: 4, color: WHITE },
      { x: 1, y: 4, color: BLACK },
      { x: 3, y: 4, color: BLACK },
      { x: 2, y: 3, color: BLACK },
    ],
  },
  {
    id: "p8",
    title: "第八关 · 上边一口气",
    hint: "靠近上边的白棋，提掉最后一口气。",
    targetCaptures: 1,
    stones: [
      { x: 4, y: 6, color: WHITE },
      { x: 3, y: 6, color: BLACK },
      { x: 5, y: 6, color: BLACK },
      { x: 4, y: 5, color: BLACK },
    ],
  },
  {
    id: "p9",
    title: "第九关 · 上下各一提",
    hint: "上下各有一块白棋，分两手提完；先上先下都可以。",
    targetCaptures: 2,
    stones: [
      { x: 4, y: 2, color: WHITE },
      { x: 3, y: 2, color: BLACK },
      { x: 5, y: 2, color: BLACK },
      { x: 4, y: 1, color: BLACK },
      { x: 4, y: 6, color: WHITE },
      { x: 3, y: 6, color: BLACK },
      { x: 5, y: 6, color: BLACK },
      { x: 4, y: 7, color: BLACK },
    ],
  },
  {
    id: "p10",
    title: "第十关 · 左下角一口气",
    hint: "左下角气很少，堵住白棋最后一口气。可与「角上一口气」对照着看。",
    targetCaptures: 1,
    stones: [
      { x: 1, y: 1, color: WHITE },
      { x: 0, y: 1, color: BLACK },
      { x: 2, y: 1, color: BLACK },
      { x: 1, y: 0, color: BLACK },
    ],
  },
];

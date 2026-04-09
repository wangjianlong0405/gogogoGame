import { describe, expect, it } from "vitest";
import { BLACK, EMPTY, WHITE } from "./types";
import {
  bestCaptureHint,
  emptyBoard,
  listLegalMoves,
  tryPlay,
} from "./engine";

describe("tryPlay", () => {
  it("拒绝棋盘外落子", () => {
    const b = emptyBoard(9);
    const r = tryPlay(b, 9, -1, 0, BLACK, [b]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("棋盘外");
  });

  it("拒绝占子点", () => {
    const b = emptyBoard(9);
    b[40] = BLACK;
    const r = tryPlay(b, 9, 4, 4, WHITE, [b]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("已经有棋子");
  });

  it("可提掉无气白子", () => {
    const size = 9;
    const b = emptyBoard(size);
    // 白唯一一气在 (4,5)，黑落该点提掉一子
    b[4 * size + 4] = WHITE;
    b[4 * size + 3] = BLACK;
    b[4 * size + 5] = BLACK;
    b[3 * size + 4] = BLACK;
    const hist = [new Uint8Array(b)];
    const r = tryPlay(b, size, 4, 5, BLACK, hist);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.captures).toBe(1);
      expect(r.board[4 * size + 4]).toBe(EMPTY);
      expect(r.board[4 * size + 5]).toBe(BLACK);
    }
  });

  it("自杀手（己方无气且不提子）不合法", () => {
    const size = 9;
    const b = emptyBoard(size);
    b[39] = BLACK;
    b[41] = BLACK;
    b[31] = BLACK;
    b[49] = BLACK;
    const hist = [new Uint8Array(b)];
    const r = tryPlay(b, size, 4, 4, WHITE, hist);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("没有气");
  });

  it("打劫：下一手与上上手全盘面重复则拒绝", () => {
    const size = 9;
    const forbidden = emptyBoard(size);
    forbidden[31] = WHITE;
    forbidden[39] = WHITE;
    forbidden[41] = WHITE;
    forbidden[49] = WHITE;

    const before = new Uint8Array(forbidden);
    before[49] = EMPTY;
    before[40] = BLACK;

    const hist = [new Uint8Array(forbidden), new Uint8Array(before)];
    const r = tryPlay(before, size, 4, 5, WHITE, hist);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("打劫");
  });
});

describe("listLegalMoves", () => {
  it("空棋盘 9 路黑先：第一手全空位皆合法", () => {
    const b = emptyBoard(9);
    const hist = [new Uint8Array(b)];
    const moves = listLegalMoves(b, 9, BLACK, hist);
    expect(moves.length).toBe(81);
  });
});

describe("bestCaptureHint", () => {
  it("在吃子关中返回合法坐标", () => {
    const size = 9;
    const b = emptyBoard(size);
    b[4 * size + 4] = WHITE;
    b[4 * size + 3] = BLACK;
    b[4 * size + 5] = BLACK;
    b[3 * size + 4] = BLACK;
    const hist = [new Uint8Array(b)];
    const h = bestCaptureHint(b, size, hist);
    expect(h).not.toBeNull();
    const r = tryPlay(b, size, h![0], h![1], BLACK, hist);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.captures).toBeGreaterThanOrEqual(1);
  });
});

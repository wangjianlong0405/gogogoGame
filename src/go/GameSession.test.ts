import { describe, expect, it } from "vitest";
import { PRACTICE_LEVELS } from "../data/practiceLevels";
import { GameSession, WIN_CAPTURE_COUNT } from "./GameSession";
import { BLACK, WHITE } from "./types";

describe("GameSession 休闲局", () => {
  it("先提满 WIN_CAPTURE_COUNT 子的一方立即获胜", () => {
    const g = new GameSession(9, "free");
    const cap = WIN_CAPTURE_COUNT;
    for (let round = 0; round < cap; round++) {
      expect(g.gameOver).toBe(false);
      const y = 1 + round * 3;
      g.play(3, y);
      g.play(4, y);
      g.play(5, y);
      g.play(2, y);
      g.play(4, y - 1);
      g.play(6, y);
      const r = g.play(4, y + 1);
      expect(r.ok).toBe(true);
      expect(g.gameBlackCaptures).toBe(round + 1);
      if (round < cap - 1) {
        expect(g.gameOver).toBe(false);
        g.play(wxDistraction(round), wyDistraction(round));
      }
    }
    expect(g.gameOver).toBe(true);
    expect(g.gameWinner).toBe(BLACK);
    expect(g.gameEndReason).toBe("CAPTURE3");
  });

  it("双方连续停一手且提子相同则和棋", () => {
    const g = new GameSession(9, "free");
    g.pass();
    g.pass();
    expect(g.gameOver).toBe(true);
    expect(g.gameWinner).toBe("draw");
    expect(g.gameEndReason).toBe("DOUBLE_PASS_DRAW");
  });

  it("双方连续停一手且提子不同则提子多者胜", () => {
    const g = new GameSession(9, "free");
    g.play(3, 1);
    g.play(4, 1);
    g.play(5, 1);
    g.play(2, 1);
    g.play(4, 0);
    g.play(6, 1);
    g.play(4, 2);
    expect(g.gameBlackCaptures).toBe(1);
    g.pass();
    g.pass();
    expect(g.gameOver).toBe(true);
    expect(g.gameWinner).toBe(BLACK);
    expect(g.gameEndReason).toBe("DOUBLE_PASS");
  });
});

function wxDistraction(round: number): number {
  return 8 - (round % 2);
}
function wyDistraction(round: number): number {
  return 7 + (round % 2);
}

describe("GameSession 吃子练习", () => {
  it("第一关：提足子数即过关", () => {
    const g = new GameSession(9, "practice_capture");
    g.loadPractice(PRACTICE_LEVELS[0]!, 0);
    expect(g.practiceWon()).toBe(false);
    const hint = g.getPracticeCaptureHint();
    expect(hint).not.toBeNull();
    const r = g.play(hint![0], hint![1]);
    expect(r.ok).toBe(true);
    expect(g.practiceBlackCaptures).toBeGreaterThanOrEqual(
      g.practiceTargetCaptures
    );
    expect(g.practiceWon()).toBe(true);
  });
});

describe("GameSession 快照", () => {
  it("toPublicSnapshot 含提子与下一手颜色", () => {
    const g = new GameSession(9, "free");
    g.play(0, 0);
    const snap = g.toPublicSnapshot();
    expect(snap.size).toBe(9);
    expect(snap.toPlay).toBe(WHITE);
    expect(snap.board.length).toBe(81);
    expect(snap.winCaptureCount).toBe(WIN_CAPTURE_COUNT);
  });
});

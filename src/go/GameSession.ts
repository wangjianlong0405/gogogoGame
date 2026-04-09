import { BLACK, WHITE, type Color, opponent, colorName } from "./types";
import {
  DEFAULT_SIZE,
  bestCaptureHint,
  boardsEqual,
  emptyBoard,
  listLegalMoves,
  tryPlay,
  type PlayResult,
} from "./engine";
import type { PracticeLevelDef } from "../data/practiceLevels";
import type { GamePublicState } from "../net/protocol";

export type GameMode = "free" | "free_vs_ai" | "practice_capture";

/** 与电脑下：温和 = 常走「不那么凶」的一手，适合幼儿减压 */
export type AiDifficulty = "normal" | "gentle";

/** 休闲对弈：先吃到指定颗数即胜 */
export const WIN_CAPTURE_COUNT = 3;

export type GameWinner = Color | "draw";

type GameMetaSnap = {
  passes: number;
  over: boolean;
  winner: GameWinner | null;
  endReason: string;
};

export class GameSession {
  size: number;
  board: Uint8Array;
  toPlay: Color;
  private history: Uint8Array[] = [];
  /** 与 history 对齐：各局面下「下一手」轮到谁 */
  private toPlayHistory: Color[] = [];
  /** 与 history 对齐：吃子练习累计黑提子数（非练习恒为 0） */
  private captureHistory: number[] = [];
  mode: GameMode;
  practiceTargetCaptures = 0;
  practiceBlackCaptures = 0;
  practiceLevelTitle = "";
  /** 与 practiceLevels.hint 一致，用于棋盘页说明 */
  practiceLevelHint = "";
  /** 吃子练习：黑方已落子次数（悔棋会同步减少） */
  practiceBlackMoves = 0;
  /** 当前吃子练习关卡 id，用于本地进度 */
  practiceLevelId = "";
  /** 当前吃子练习在列表中的下标，-1 表示非列表进入 */
  practiceLevelIndex = -1;
  private practiceLevelDef: PracticeLevelDef | null = null;
  /** 仅 free_vs_ai 时生效 */
  aiDifficulty: AiDifficulty = "normal";
  /** 上一手落子坐标（停一手不更新；悔棋后清空） */
  lastMove: { x: number; y: number } | null = null;
  /** 自由 / 人机对局：双方提子数（与 history 同步，悔棋可恢复） */
  gameBlackCaptures = 0;
  gameWhiteCaptures = 0;
  /** 与 history 等长，每帧对应黑白累计提子 */
  private gameCapSnap: { b: number; w: number }[] = [{ b: 0, w: 0 }];
  /** 连续 pass 次数（仅 free / free_vs_ai；练习关内部 pass 不计） */
  private passesInARow = 0;
  /** 自由 / 人机：终局 */
  gameOver = false;
  /** 终局胜者；和棋为 'draw' */
  gameWinner: GameWinner | null = null;
  gameEndReason = "";
  private metaSnap: GameMetaSnap[] = [
    { passes: 0, over: false, winner: null, endReason: "" },
  ];

  constructor(size = DEFAULT_SIZE, mode: GameMode = "free") {
    this.size = size;
    this.mode = mode;
    this.board = emptyBoard(size);
    this.toPlay = BLACK;
    this.history.push(new Uint8Array(this.board));
    this.toPlayHistory.push(BLACK);
    this.captureHistory.push(0);
    this.gameCapSnap = [{ b: 0, w: 0 }];
    this.passesInARow = 0;
    this.gameOver = false;
    this.gameWinner = null;
    this.gameEndReason = "";
    this.metaSnap = [{ passes: 0, over: false, winner: null, endReason: "" }];
  }

  reset(): void {
    this.board = emptyBoard(this.size);
    this.toPlay = BLACK;
    this.history = [new Uint8Array(this.board)];
    this.toPlayHistory = [BLACK];
    this.practiceBlackCaptures = 0;
    this.practiceBlackMoves = 0;
    this.practiceLevelTitle = "";
    this.practiceLevelHint = "";
    this.practiceLevelId = "";
    this.practiceLevelIndex = -1;
    this.practiceLevelDef = null;
    this.captureHistory = [0];
    this.lastMove = null;
    this.gameBlackCaptures = 0;
    this.gameWhiteCaptures = 0;
    this.gameCapSnap = [{ b: 0, w: 0 }];
    this.passesInARow = 0;
    this.gameOver = false;
    this.gameWinner = null;
    this.gameEndReason = "";
    this.metaSnap = [{ passes: 0, over: false, winner: null, endReason: "" }];
  }

  loadPractice(level: PracticeLevelDef, index: number): void {
    this.reset();
    this.mode = "practice_capture";
    this.practiceTargetCaptures = level.targetCaptures;
    this.practiceLevelTitle = level.title;
    this.practiceLevelHint = level.hint;
    this.practiceLevelId = level.id;
    this.practiceLevelIndex = index;
    this.practiceLevelDef = level;
    const s = this.size;
    const b = this.board;
    for (const st of level.stones) {
      b[st.y * s + st.x] = st.color;
    }
    this.toPlay = BLACK;
    this.history = [new Uint8Array(this.board)];
    this.toPlayHistory = [BLACK];
    this.captureHistory = [0];
    this.passesInARow = 0;
    this.gameOver = false;
    this.gameWinner = null;
    this.gameEndReason = "";
    this.metaSnap = [{ passes: 0, over: false, winner: null, endReason: "" }];
  }

  /** 恢复本关初始棋形（用于幼儿误触重来） */
  restartPractice(): void {
    const level = this.practiceLevelDef;
    const idx = this.practiceLevelIndex;
    if (this.mode !== "practice_capture" || !level || idx < 0) return;
    this.loadPractice(level, idx);
  }

  /** 吃子练习：提示落点（见 engine.bestCaptureHint） */
  getPracticeCaptureHint(): [number, number] | null {
    if (this.mode !== "practice_capture" || this.practiceWon()) return null;
    return bestCaptureHint(this.board, this.size, this.history);
  }

  play(x: number, y: number): PlayResult {
    if (this.casualFinished()) {
      return { ok: false, reason: "对局已结束" };
    }
    const mover = this.toPlay;
    const res = tryPlay(this.board, this.size, x, y, mover, this.history);
    if (!res.ok) return res;

    this.board = res.board;
    this.lastMove = { x, y };

    if (this.mode === "practice_capture" && mover === BLACK) {
      this.practiceBlackCaptures += res.captures;
      this.practiceBlackMoves += 1;
    }
    if (this.mode === "free" || this.mode === "free_vs_ai") {
      this.passesInARow = 0;
      if (mover === BLACK) this.gameBlackCaptures += res.captures;
      else this.gameWhiteCaptures += res.captures;
      if (this.gameBlackCaptures >= WIN_CAPTURE_COUNT) {
        this.endCasualWin(BLACK, "CAPTURE3");
      } else if (this.gameWhiteCaptures >= WIN_CAPTURE_COUNT) {
        this.endCasualWin(WHITE, "CAPTURE3");
      }
    }

    if (!this.gameOver) {
      this.toPlay = opponent(mover);
    }
    this.history.push(new Uint8Array(this.board));
    this.toPlayHistory.push(this.toPlay);
    this.captureHistory.push(this.practiceBlackCaptures);
    this.gameCapSnap.push({
      b: this.gameBlackCaptures,
      w: this.gameWhiteCaptures,
    });
    this.pushMeta();

    if (
      this.mode === "practice_capture" &&
      this.toPlay === WHITE &&
      !this.practiceWon()
    ) {
      this.pass();
    }

    return res;
  }

  /** 电脑执白：优先吃子，否则随机合法点；无点可下则 pass */
  playAiWhite(): PlayResult | null {
    if (this.mode !== "free_vs_ai" || this.toPlay !== WHITE) return null;
    if (this.casualFinished()) return null;

    const moves = listLegalMoves(this.board, this.size, WHITE, this.history);
    if (moves.length === 0) {
      this.pass();
      return null;
    }

    let best: [number, number][] = [];
    let bestCap = -1;
    for (const [x, y] of moves) {
      const r = tryPlay(this.board, this.size, x, y, WHITE, this.history);
      if (!r.ok) continue;
      if (r.captures > bestCap) {
        bestCap = r.captures;
        best = [[x, y]];
      } else if (r.captures === bestCap) {
        best.push([x, y]);
      }
    }

    const greedyPool = best.length ? best : moves;
    const gentleBlend =
      this.aiDifficulty === "gentle" && Math.random() < 0.55;
    const pickPool = gentleBlend ? moves : greedyPool;
    const pick = pickPool[Math.floor(Math.random() * pickPool.length)]!;
    return this.play(pick[0], pick[1]);
  }

  pass(): void {
    if (this.casualFinished() && (this.mode === "free" || this.mode === "free_vs_ai")) {
      return;
    }
    this.lastMove = null;

    if (this.mode === "free" || this.mode === "free_vs_ai") {
      this.passesInARow++;
      if (this.passesInARow >= 2) {
        this.endCasualDoublePass();
        this.history.push(new Uint8Array(this.board));
        this.toPlayHistory.push(this.toPlay);
        this.captureHistory.push(this.practiceBlackCaptures);
        this.gameCapSnap.push({
          b: this.gameBlackCaptures,
          w: this.gameWhiteCaptures,
        });
        this.pushMeta();
        return;
      }
    }

    this.toPlay = opponent(this.toPlay);
    this.history.push(new Uint8Array(this.board));
    this.toPlayHistory.push(this.toPlay);
    this.captureHistory.push(this.practiceBlackCaptures);
    this.gameCapSnap.push({
      b: this.gameBlackCaptures,
      w: this.gameWhiteCaptures,
    });
    this.pushMeta();
  }

  /** 是否还能悔棋（至少下过一手） */
  canUndo(): boolean {
    return this.history.length > 1;
  }

  /** 悔棋一步：吃子练习会同时撤销白方自动停一手（若末两帧局面相同） */
  undo(): boolean {
    if (this.history.length <= 1) return false;
    const dup =
      this.mode === "practice_capture" &&
      this.history.length >= 2 &&
      boardsEqual(
        this.history[this.history.length - 1]!,
        this.history[this.history.length - 2]!,
        this.size
      );
    this.history.pop();
    this.toPlayHistory.pop();
    this.captureHistory.pop();
    this.gameCapSnap.pop();
    this.metaSnap.pop();
    if (dup && this.history.length > 1) {
      this.history.pop();
      this.toPlayHistory.pop();
      this.captureHistory.pop();
      this.gameCapSnap.pop();
      this.metaSnap.pop();
    }
    const snap = this.history[this.history.length - 1]!;
    this.board = new Uint8Array(snap);
    this.toPlay = this.toPlayHistory[this.history.length - 1]!;
    this.practiceBlackCaptures = this.captureHistory[this.captureHistory.length - 1]!;
    const gc = this.gameCapSnap[this.gameCapSnap.length - 1]!;
    this.gameBlackCaptures = gc.b;
    this.gameWhiteCaptures = gc.w;
    const m = this.metaSnap[this.metaSnap.length - 1]!;
    this.passesInARow = m.passes;
    this.gameOver = m.over;
    this.gameWinner = m.winner;
    this.gameEndReason = m.endReason;
    if (this.mode === "practice_capture") {
      this.practiceBlackMoves = Math.max(0, this.practiceBlackMoves - 1);
    }
    this.lastMove = null;
    return true;
  }

  statusLine(): string {
    if (this.casualFinished()) {
      const cap = `提子 黑${this.gameBlackCaptures} · 白${this.gameWhiteCaptures}`;
      if (this.gameWinner === "draw") {
        return `和棋！双方各停一手后提子相同（${cap}）`;
      }
      if (this.gameWinner === BLACK) {
        if (this.gameEndReason === "CAPTURE3") {
          return `黑胜！先吃到 ${WIN_CAPTURE_COUNT} 子（${cap}）`;
        }
        return `黑胜！双方连续停一手，提子更多（${cap}）`;
      }
      if (this.gameWinner === WHITE) {
        if (this.gameEndReason === "CAPTURE3") {
          return `白胜！先吃到 ${WIN_CAPTURE_COUNT} 子（${cap}）`;
        }
        return `白胜！双方连续停一手，提子更多（${cap}）`;
      }
      return `对局结束（${cap}）`;
    }
    if (this.mode === "practice_capture" && this.practiceWon()) {
      return `本关完成！共 ${this.practiceBlackMoves} 手`;
    }
    if (this.mode === "practice_capture" && !this.practiceWon()) {
      return `已下 ${this.practiceBlackMoves} 手 · 提子 ${this.practiceBlackCaptures}/${this.practiceTargetCaptures}`;
    }
    if (this.mode === "free_vs_ai" && this.toPlay === WHITE) {
      return `电脑思考中… · 目标先吃 ${WIN_CAPTURE_COUNT} 子 · 提子 黑${this.gameBlackCaptures} · 白${this.gameWhiteCaptures}`;
    }
    const capHint = ` · 目标先吃 ${WIN_CAPTURE_COUNT} 子 · 提子 黑${this.gameBlackCaptures} · 白${this.gameWhiteCaptures}`;
    const aiHint =
      this.mode === "free_vs_ai"
        ? ` · 电脑${this.aiDifficulty === "gentle" ? "温和" : "标准"}`
        : "";
    return `轮到 ${colorName(this.toPlay)}${aiHint}${capHint}`;
  }

  practiceWon(): boolean {
    return (
      this.mode === "practice_capture" &&
      this.practiceBlackCaptures >= this.practiceTargetCaptures
    );
  }

  isHumanTurn(): boolean {
    if (this.mode === "practice_capture" && this.practiceWon()) return false;
    if (this.casualFinished()) return false;
    if (this.mode === "free_vs_ai") return this.toPlay === BLACK;
    return true;
  }

  /** 双人对弈 / 人机：是否已因吃子或双停结束 */
  casualFinished(): boolean {
    if (this.mode !== "free" && this.mode !== "free_vs_ai") return false;
    return this.gameOver;
  }

  isGameFinished(): boolean {
    if (this.mode === "practice_capture") return this.practiceWon();
    if (this.mode === "free" || this.mode === "free_vs_ai") return this.gameOver;
    return false;
  }

  private pushMeta(): void {
    this.metaSnap.push({
      passes: this.passesInARow,
      over: this.gameOver,
      winner: this.gameWinner,
      endReason: this.gameEndReason,
    });
  }

  private endCasualWin(winner: Color, reason: string): void {
    this.gameOver = true;
    this.gameWinner = winner;
    this.gameEndReason = reason;
  }

  private endCasualDoublePass(): void {
    this.gameOver = true;
    if (this.gameBlackCaptures > this.gameWhiteCaptures) {
      this.gameWinner = BLACK;
      this.gameEndReason = "DOUBLE_PASS";
    } else if (this.gameWhiteCaptures > this.gameBlackCaptures) {
      this.gameWinner = WHITE;
      this.gameEndReason = "DOUBLE_PASS";
    } else {
      this.gameWinner = "draw";
      this.gameEndReason = "DOUBLE_PASS_DRAW";
    }
  }

  /** 在线对弈：序列化权威状态 */
  toPublicSnapshot(): GamePublicState {
    return {
      size: this.size,
      board: Array.from(this.board),
      toPlay: this.toPlay,
      gameBlackCaptures: this.gameBlackCaptures,
      gameWhiteCaptures: this.gameWhiteCaptures,
      gameOver: this.gameOver,
      gameWinner: this.gameWinner,
      gameEndReason: this.gameEndReason,
      lastMove: this.lastMove,
      winCaptureCount: WIN_CAPTURE_COUNT,
    };
  }
}

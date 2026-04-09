/**
 * 吃子练习关卡枚举（开发用）：对每关用 GameSession.play() 模拟真实练习（含白方自动 pass），
 * 输出首着合法点数、提子数分布、是否一手过关、以及需两手时的第二手示例。
 *
 * 运行（仓库根目录，需已 `npm install`，根 devDependencies 含 tsx）：
 *   npm run analyze:levels
 *
 * 等价：
 *   npx tsx scripts/analyze-practice-levels.ts
 *
 * 修改了 PRACTICE_LEVELS 棋形或 WIN_CAPTURE_COUNT 规则后，可跑一次核对唯一解/两手路径。
 */
import { PRACTICE_LEVELS } from "../src/data/practiceLevels";
import { GameSession } from "../src/go/GameSession";
import { BLACK } from "../src/go/types";
import { listLegalMoves } from "../src/go/engine";

function cloneSessionFromLevel(levelIndex: number): GameSession {
  const level = PRACTICE_LEVELS[levelIndex]!;
  const g = new GameSession(9, "practice_capture");
  g.loadPractice(level, levelIndex);
  return g;
}

function main() {
  for (let li = 0; li < PRACTICE_LEVELS.length; li++) {
    const level = PRACTICE_LEVELS[li]!;
    const base = cloneSessionFromLevel(li);
    const moves = listLegalMoves(base.board, base.size, BLACK, base.history);
    const first: { x: number; y: number; caps: number; winsNow: boolean }[] = [];

    for (const [x, y] of moves) {
      const g = cloneSessionFromLevel(li);
      const r = g.play(x, y);
      if (!r.ok) continue;
      first.push({
        x,
        y,
        caps: r.captures,
        winsNow: g.practiceWon(),
      });
    }

    const maxCap = first.length ? Math.max(...first.map((m) => m.caps)) : 0;
    const bestFirst = first.filter((m) => m.caps === maxCap);
    const winFirst = first.filter((m) => m.winsNow);

    console.log("\n" + "=".repeat(60));
    console.log(`${level.id} ${level.title}`);
    console.log(`目标提子: ${level.targetCaptures}`);
    console.log(`首着合法点总数: ${first.length}`);
    console.log(
      `首着提子数分布: ${[...new Set(first.map((m) => m.caps))]
        .sort((a, b) => a - b)
        .map((c) => `${c}子×${first.filter((m) => m.caps === c).length}`)
        .join(", ")}`
    );
    console.log(`首着即过关点数: ${winFirst.length}`);
    if (winFirst.length && winFirst.length <= 12) {
      console.log(
        `  首着过关坐标: ${winFirst.map((m) => `(${m.x},${m.y})`).join(" ")}`
      );
    } else if (winFirst.length > 12) {
      console.log(`  （过关点过多，略去坐标列表）`);
    }

    if (!winFirst.length && first.length) {
      // 需至少两手：枚举第二手（在每种首着之后）
      const secondStats: {
        first: string;
        secondCount: number;
        winSecond: number;
        example?: string;
      }[] = [];

      for (const m1 of first) {
        const g1 = cloneSessionFromLevel(li);
        const r1 = g1.play(m1.x, m1.y);
        if (!r1.ok || g1.practiceWon()) continue;
        const moves2 = listLegalMoves(g1.board, g1.size, BLACK, g1.history);
        let wins = 0;
        let ex: string | undefined;
        for (const [x2, y2] of moves2) {
          const g2 = cloneSessionFromLevel(li);
          g2.play(m1.x, m1.y);
          const r2 = g2.play(x2, y2);
          if (!r2.ok) continue;
          if (g2.practiceWon()) {
            wins++;
            if (!ex) ex = `(${m1.x},${m1.y})→(${x2},${y2})`;
          }
        }
        secondStats.push({
          first: `(${m1.x},${m1.y}) 提${m1.caps}`,
          secondCount: moves2.length,
          winSecond: wins,
          example: ex,
        });
      }

      const anyWin = secondStats.some((s) => s.winSecond > 0);
      console.log(`首着无法直接过关；需第二手枚举: ${anyWin ? "是" : "否"}`);
      for (const s of secondStats) {
        if (s.winSecond > 0) {
          console.log(
            `  首着 ${s.first} → 第二手合法 ${s.secondCount} 点，其中可过关 ${s.winSecond} 点 · 例 ${s.example ?? ""}`
          );
        }
      }
    }

    if (bestFirst.length && bestFirst.length <= 8) {
      console.log(
        `「提子最多」的首着 (${maxCap} 子): ${bestFirst.map((m) => `(${m.x},${m.y})`).join(" ")}`
      );
    }
  }
  console.log("\n" + "=".repeat(60) + "\n");
}

main();

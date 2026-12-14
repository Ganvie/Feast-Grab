import { expect, it } from "vitest";
import { GameRules } from "../src/core/GameRules";
import { levels, hell } from "../src/data/levels";
import { fresh, record } from "../src/storage/saveStore";
import { verify } from "../src/core/verify";
import type { Item } from "../src/core/types";
const play = (n = 1) => {
  const g = new GameRules(levels[n - 1]);
  g.dispatch({ kind: "ready" }, 0);
  return g;
};
const pick = (g: GameRules, item: Item, at = 0) =>
  g.dispatch({ kind: "pick", source: "board", id: item.id }, at);
it("guide holds time and rejects wrong picks until skipped", () => {
  const g = play();
  expect(pick(g, g.board[0], 150000).ok).toBe(false);
  expect(g.left).toBe(90000);
  g.dispatch({ kind: "skip" }, 150000);
  expect(pick(g, g.board[0], 239999).ok).toBe(true);
  expect(g.left).toBe(1);
});
it("only a pre-deadline final match wins", () => {
  for (const at of [109999, 110000]) {
    const g = play(2);
    while (g.board.length > 1) pick(g, g.board[g.board.length - 1]);
    pick(g, g.board[0], at);
    g.dispatch({ kind: "tick" }, 120000);
    expect(g.phase).toBe(at === 109999 ? "won" : "lost_time");
  }
});
it("undo returns the grouped ID, then becomes unavailable after a tool", () => {
  const g = play(7);
  for (const type of [12, 13, 12])
    pick(
      g,
      g.board.find((i) => i.foodType === type)!,
    );
  const id = g.dock[1].id;
  expect(g.dispatch({ kind: "undo" }, 0).ok).toBe(true);
  expect(g.board[g.board.length - 1].id).toBe(id);
  expect(g.dock.map((i) => i.foodType)).toEqual([12, 13]);
  pick(g, g.board[0]);
  g.dispatch({ kind: "pop" }, 0);
  expect(g.dispatch({ kind: "undo" }, 0).ok).toBe(false);
});
it("hell loses on seven unmatched items without revive or pop/magnet", () => {
  const g = play(16);
  for (const kind of ["pop", "magnet"] as const)
    expect(g.dispatch({ kind }, 0).ok).toBe(false);
  for (let i = 0; i < 7; i++)
    pick(
      g,
      g.board.find((p) => p.foodType === i)!,
    );
  expect(g.phase).toBe("lost_full");
  expect(g.canRevive).toBe(false);
});
it("exhausted shuffle stays locked and preserves quota on double dispatch", () => {
  const g = play(16);
  expect(g.dispatch({ kind: "shuffle" }, 0).ok).toBe(true);
  expect(g.dispatch({ kind: "shuffle" }, 0).ok).toBe(false);
  g.dispatch({ kind: "pause" }, 500);
  g.dispatch({ kind: "resume" }, 80000);
  expect(g.phase).toBe("shuffling");
  g.dispatch({ kind: "ready" }, 81000);
  expect(g.left).toBe(85000);
  expect(g.dispatch({ kind: "shuffle" }, 81000).ok).toBe(false);
});
it("no operation revives an earlier record or lowers a previous high", () => {
  const g = verify(hell).rules;
  const save = fresh();
  save.hell = { wins: 2, groups: 88, combo: 35, fastest: 101000 };
  expect(record(save, g, false).hell).toEqual({ ...save.hell, wins: 3 });
});
it("many command sequences preserve IDs, budget and grouping", () => {
  let seed = 109;
  const next = (n: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed % n;
  };
  for (const l of levels) {
    const g = play(l.id);
    g.dispatch({ kind: "skip" }, 0);
    for (let i = 1; i < 150; i++) {
      if (g.ended && !g.canRevive) break;
      const choice = next(10);
      if (g.canRevive) g.dispatch({ kind: "revive" }, i);
      else if (g.phase !== "playing") g.dispatch({ kind: "ready" }, i);
      else if (choice < 4)
        g.dispatch(
          { kind: (["undo", "shuffle", "pop", "magnet"] as const)[choice] },
          i,
        );
      else if ((choice === 4 || !g.board.length) && g.staging.length)
        g.dispatch({ kind: "pick", source: "staging", id: g.staging[0].id }, i);
      else if (g.board.length) pick(g, g.board[next(g.board.length)], i);
      const all = [
        ...g.pending.flat(),
        ...g.board,
        ...g.staging,
        ...g.dock,
        ...g.cleared,
      ];
      expect(new Set(all.map((p) => p.id)).size).toBe(
        l.waves.reduce((a, b) => a + b),
      );
      expect(
        g.dock.length <= 7 &&
          g.staging.length <= 3 &&
          Object.values(g.tools).every((v) => v >= 0),
      ).toBe(true);
    }
  }
});

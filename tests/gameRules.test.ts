import { it, expect } from "vitest";
import { GameRules, stars } from "../src/core/GameRules";
import { levels } from "../src/data/levels";
import { record, fresh } from "../src/storage/saveStore";
function start(n = 8) {
  const g = new GameRules(levels[n - 1]);
  g.dispatch({ kind: "ready" }, 0);
  return g;
}
function pick(g: GameRules, t: number, now = 0) {
  return g.dispatch(
    {
      kind: "pick",
      source: "board",
      id: g.board.find((i) => i.foodType === t)!.id,
    },
    now,
  );
}
function fill(g: GameRules) {
  for (const t of [12, 13, 12, 14, 15, 9]) pick(g, t);
}
it("seventh completes before loss, duplicate and stale picks ignored", () => {
  const g = start();
  fill(g);
  expect(g.dock.map((i) => i.foodType)).toEqual([12, 12, 13, 14, 15, 9]);
  const r = pick(g, 12);
  expect(r.cleared).toHaveLength(3);
  expect(
    g.dispatch({ kind: "pick", source: "board", id: r.cleared![2].id }, 1).ok,
  ).toBe(false);
  pick(g, 6);
  expect(g.dock).toHaveLength(5);
  expect(g.dispatch({ kind: "undo" }, 1).ok).toBe(true);
});
it("seventh nonmatch locks even if next input could clear, revive only once", () => {
  const g = start();
  fill(g);
  pick(g, 6);
  expect(pick(g, 12).ok).toBe(false);
  expect(g.phase).toBe("lost_full");
  const ids = g.dock.slice(0, 3).map((b) => b.id);
  g.dispatch({ kind: "revive" }, 1234);
  expect(g.board.slice(-3).map((i) => i.id)).toEqual(ids);
  expect(g.left).toBe(190000);
  expect(g.lastPick).toBeUndefined();
  g.dispatch({ kind: "tick" }, 300000);
  expect(g.canRevive).toBe(false);
});
it("stops on transitions and pause, rejects deadline, times out with empty dock", () => {
  const g = start();
  g.dispatch({ kind: "pause" }, 100);
  g.dispatch({ kind: "resume" }, 2100);
  g.dispatch({ kind: "shuffle" }, 2200);
  expect(pick(g, 12, 2800).ok).toBe(false);
  g.dispatch({ kind: "ready" }, 3200);
  expect(pick(g, 12, 183000).ok).toBe(false);
  expect(g.phase).toBe("lost_time");
  g.dispatch({ kind: "revive" }, 200000);
  expect(g.left).toBe(30000);
  expect([75, 50, 49, 30].map((x) => stars(x, 100, 30))).toEqual([3, 2, 1, 1]);
});
it("pop partial capacity and staging undo, no double undo", () => {
  const g = start();
  g.tools.pop = 3;
  expect(g.dispatch({ kind: "pop" }, 0).ok).toBe(false);
  pick(g, 12);
  pick(g, 13);
  g.dispatch({ kind: "pop" }, 0);
  pick(g, 9);
  pick(g, 15);
  g.dispatch({ kind: "pop" }, 0);
  expect(g.dock.map((i) => i.foodType)).toEqual([15]);
  expect(g.dispatch({ kind: "pop" }, 0).ok).toBe(false);
  expect(g.tools.pop).toBe(1);
  const id = g.staging[0].id;
  g.dispatch({ kind: "pick", source: "staging", id }, 0);
  g.dispatch({ kind: "undo" }, 0);
  expect(g.staging.some((i) => i.id === id)).toBe(true);
  expect(g.dispatch({ kind: "undo" }, 0).ok).toBe(false);
  expect(g.tools.undo).toBe(0);
});
it("magnet prioritises leftmost pair over singles and never allocates slot eight", () => {
  const g = start();
  for (const t of [9, 12, 13, 12, 13, 15]) pick(g, t);
  expect(
    g.dispatch({ kind: "magnet" }, 0).cleared?.map((i) => i.foodType),
  ).toEqual([12, 12, 12]);
  expect(g.dock).toHaveLength(4);
  expect(g.lastPick).toBeUndefined();
  const s = start();
  for (const t of [12, 13, 14, 15, 9, 6]) pick(s, t);
  s.dispatch({ kind: "magnet" }, 0);
  expect(s.dock).toHaveLength(5);
  expect(s.cleared[0].foodType).toBe(12);
  const empty = start();
  expect(empty.dispatch({ kind: "magnet" }, 0).cleared).toHaveLength(3);
});
it("magnet excludes staged and pending items and shuffle needs two", () => {
  const g = start();
  const single = g.board.find(
    (b) => g.board.filter((p) => p.foodType === b.foodType).length === 3,
  )!.foodType;
  pick(g, single);
  g.dispatch({ kind: "pop" }, 0);
  pick(g, single);
  expect(g.dispatch({ kind: "magnet" }, 0).ok).toBe(false);
  expect(g.tools.magnet).toBe(1);
  g.board = g.board.slice(0, 1);
  expect(g.dispatch({ kind: "shuffle" }, 0).ok).toBe(false);
  expect(g.tools.shuffle).toBe(1);
});
it("shuffle flips priority and preserves dock, staging and board identities", () => {
  const g = start();
  pick(g, 12);
  g.dispatch({ kind: "pop" }, 0);
  pick(g, 13);
  const ids = g.board.map((i) => i.id);
  g.dispatch({ kind: "shuffle" }, 0);
  expect(g.board.map((i) => i.id)).toEqual(ids.reverse());
  expect(g.staging.length + g.dock.length).toBe(2);
  expect(g.tools.shuffle).toBe(0);
  expect(g.lastPick).toBeUndefined();
});
it("last wave waits for staging and preview leaves save untouched", () => {
  const g = start(4);
  const food = g.board[0].foodType;
  pick(g, food);
  g.dispatch({ kind: "pop" }, 0);
  for (const wave of [1, 2]) {
    for (const t of new Set(g.board.map((i) => i.foodType)))
      while (g.board.some((i) => i.foodType === t) && g.wave === wave)
        pick(g, t);
    if (wave === 1) {
      expect(g.phase).toBe("dealing");
      expect(g.lastPick).toBeUndefined();
      g.dispatch({ kind: "ready" }, 0);
    }
  }
  expect(g.phase).toBe("playing");
  g.dispatch({ kind: "pick", source: "staging", id: g.staging[0].id }, 0);
  expect(g.phase).toBe("won");
  const save = fresh();
  expect(record(save, g, true)).toBe(save);
  expect(record(save, g, false).stars[3]).toBe(3);
});
it("combo includes 3500ms, resets and caps, clear invalidates undo", () => {
  const g = start();
  for (const [i, t] of [12, 13, 14, 15, 9, 6].entries()) {
    for (let j = 0; j < 3; j++) pick(g, t, 3500 * i + (i === 5 ? 1 : 0));
    expect(g.multiplier).toBe([1, 1.5, 2, 3, 3, 1][i]);
  }
  expect(g.dispatch({ kind: "undo" }, 20000).ok).toBe(false);
});

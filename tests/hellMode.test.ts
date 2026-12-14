import { it, expect } from "vitest";
import { hell } from "../src/data/levels";
import { GameRules } from "../src/core/GameRules";
import { verify } from "../src/core/verify";
import { coverage, fog } from "../src/core/geometry";
import { fresh, record } from "../src/storage/saveStore";
it("hell grants exactly 2.5s up to 85s, including last millisecond", () => {
  const g = new GameRules(hell);
  g.dispatch({ kind: "ready" }, 0);
  expect(g.tools).toEqual({ pop: 0, magnet: 0, shuffle: 1, undo: 1 });
  for (const [i, t] of [1000, 6000, 88499].entries()) {
    for (const item of g.board.filter((b) => b.foodType === i))
      g.dispatch({ kind: "pick", source: "board", id: item.id }, t);
    expect(g.left).toBe([85000, 82500, 2501][i]);
  }
  g.dispatch({ kind: "tick" }, 91000);
  expect(g.dispatch({ kind: "revive" }, 91001).ok).toBe(false);
  const save = record(fresh(), g, false);
  expect(save.hell.groups).toBe(3);
  expect(save.hell.wins).toBe(0);
  expect(save.collection).toHaveLength(0);
});
it("hell floor has actual fog, with inclusive threshold", () => {
  const g = new GameRules(hell);
  expect(g.board.some((b, i) => fog(true, b.layer, coverage(g.board, i)))).toBe(
    true,
  );
  expect([0.54, 0.55, 0.56].map((r) => fog(true, 0, r))).toEqual([
    false,
    true,
    true,
  ]);
  expect(fog(false, 0, 1) || fog(true, 4, 1)).toBe(false);
});
it("independent hell stats track effective time and combo", () => {
  const { rules } = verify(hell);
  const save = record(fresh(), rules, false);
  expect(save.hell).toEqual({
    groups: 88,
    wins: 1,
    fastest: 264 * 1100,
    combo: 22,
  });
  expect(save.stars.every((n) => !n)).toBe(true);
});

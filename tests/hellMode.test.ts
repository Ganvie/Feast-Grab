import { it, expect } from "vitest";
import { hell, makeHellLevel, groupsOf } from "../src/data/levels";
import { GameRules } from "../src/core/GameRules";
import { verify } from "../src/core/verify";
import { generate } from "../src/core/LevelGenerator";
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
  expect(save.bestHellLayers).toBe(10);
});
it.each(Array.from({ length: 101 }, (_, n) => n))(
  "hell %i layers spans the range, conserves IDs and wins without tools",
  (layers) => {
    const level = makeHellLevel(layers);
    const waves = generate(level),
      all = waves.flat();
    expect(new Set(all.map((i) => i.layer)).size).toBe(Math.max(1, layers));
    expect(new Set(all.map((i) => i.foodType)).size).toBe(22);
    const count = layers === 0 ? 11 : layers < 50 ? 4 : layers < 90 ? 5 : 6;
    const size = [6, 18, 24, 30, 33, 39, 45, 51, 54, 60][layers] ?? 66;
    expect(level.waves).toEqual(Array(count).fill(size));
    expect(level.limit).toBe(layers < 90 ? 85 : 95);
    expect(level.bonusSeconds).toBe(layers < 50 ? 2.5 : 3);
    const { rules } = verify(level);
    expect(rules.groups).toBe(groupsOf(level));
    expect(new Set(rules.cleared.map((p) => p.id)).size).toBe(count * size);
    expect(rules.left).toBeGreaterThan(0);
  },
);
it("validates and isolates versioned records including zero", () => {
  for (const n of [-1, 0.5, 101, NaN]) expect(() => makeHellLevel(n)).toThrow();
  const flat = record(fresh(), verify(makeHellLevel(0)).rules, false);
  const both = record(flat, verify(makeHellLevel(100)).rules, false);
  expect(both.hellRecords["v2-0"].groups).toBe(22);
  expect(both.hellRecords["v2-100"].groups).toBe(132);
  expect(both.hell.wins).toBe(2);
  expect(both.bestHellLayers).toBe(100);
});

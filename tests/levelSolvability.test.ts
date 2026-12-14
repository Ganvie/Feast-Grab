import { it, expect } from "vitest";
import { levels } from "../src/data/levels";
import { generate } from "../src/core/LevelGenerator";
import { verify } from "../src/core/verify";
import { contains, hit, target } from "../src/core/geometry";
import { foods } from "../src/data/foods";
it.each(levels)(
  "$id $name has a no-tool path via real hits and conserves all IDs",
  (level) => {
    const waves = generate(level),
      all = waves.flat();
    expect(waves.map((w) => w.length)).toEqual(level.waves);
    expect(new Set(all.map((i) => i.foodType))).toEqual(new Set(level.menu));
    if (level.id === 15)
      expect(
        waves.at(-1)!.filter((i) => i.foodType === 21).length,
      ).toBeGreaterThanOrEqual(3);
    for (const wave of waves) {
      expect(wave.length).toBeLessThanOrEqual(84);
      const planes = new Set(wave.map((b) => b.layer));
      expect(planes.size).toBe(
        [3, 3, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6][level.id - 1],
      );
      if (level.hell)
        expect(new Set(wave.map((b) => b.foodType)).size).toBe(22);
      for (const b of wave) {
        expect(Math.hypot(b.x - 180, b.y - 180)).toBeLessThan(130);
        for (const a of wave) {
          if (
            a.layer === b.layer &&
            a.id < b.id &&
            Math.hypot(a.x - b.x, a.y - b.y) < 60
          )
            throw Error("overlapping slots");
        }
      }
      for (const t of level.menu)
        expect(wave.filter((i) => i.foodType === t).length % 3).toBe(0);
    }
    const { rules, path, peak } = verify(level, (g) => {
      const items = [
        ...g.pending.flat(),
        ...g.board,
        ...g.dock,
        ...g.staging,
        ...g.cleared,
      ];
      if (
        items.length !== all.length ||
        new Set(items.map((i) => i.id)).size !== all.length ||
        items.some((i) => all[i.id - 1].foodType !== i.foodType)
      )
        throw Error("inventory");
      const counts = Array(22).fill(0);
      for (const i of g.cleared) counts[i.foodType]++;
      if (counts.some((n) => n % 3)) throw Error("partial clear");
    });
    if (level.id >= 7) expect(peak).toBe(6);
    expect(path).toHaveLength(all.length);
    expect(all).toHaveLength(
      [
        24, 48, 66, 78, 96, 114, 114, 132, 150, 150, 168, 186, 198, 216, 240,
        264,
      ][level.id - 1],
    );
    expect(rules.cleared).toHaveLength(all.length);
  },
);
it("hits in paint order through a hole and rotates long food", () => {
  expect(new Set(levels.slice(0, 15).flatMap((l) => l.menu)).size).toBe(
    foods.length,
  );
  const a = generate(levels[0])[0][0],
    b = { ...a, id: 42, foodType: 19 };
  a.foodType = 0;
  expect(hit([a, b], a)).toBe(a);
  expect(hit([a, b], target(b))).toBe(b);
  expect(contains(12, 25, 0)).toBe(true);
  expect(
    hit([{ ...a, foodType: 12, angle: Math.PI / 2 }], { x: a.x + 25, y: a.y }),
  ).toBeUndefined();
});

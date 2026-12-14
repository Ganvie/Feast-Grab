import { it, expect } from "vitest";
import { levels } from "../src/data/levels";
import { generate } from "../src/core/LevelGenerator";
import { verify } from "../src/core/verify";
import { foods } from "../src/data/foods";
it.each(levels)(
  "$id $name has a no-tool path via rule dispatch and conserves all IDs",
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
      expect(wave.length).toBeLessThanOrEqual(66);
      const planes = new Set(wave.map((b) => b.layer));
      if (!level.hell)
        expect(planes.size).toBe(
          [3, 5, 6, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10][level.id - 1],
        );
      if (level.hell)
        expect(new Set(wave.map((b) => b.foodType)).size).toBe(22);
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
it("covers the full menu and keeps late waves capped", () => {
  expect(new Set(levels.slice(0, 15).flatMap((l) => l.menu)).size).toBe(
    foods.length,
  );
  expect([9, 10, 13, 14, 15].map((i) => levels[i - 1].waves)).toEqual([
    [51, 48, 51],
    [51, 48, 51],
    [66, 66, 66],
    [54, 54, 54, 54],
    [60, 60, 60, 60],
  ]);
});

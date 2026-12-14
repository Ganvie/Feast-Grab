import { expect, it } from "vitest";
import { filter, PhysicsWorld } from "../src/engine/PhysicsWorld";
import { generate, layout } from "../src/core/LevelGenerator";
import { levels, hell } from "../src/data/levels";
it("uses six independent planes and one common wall", () => {
  expect([-1, 0, 1, 2, 3, 4, 5].map(filter)).toEqual(
    [1, 2, 4, 8, 16, 32, 64].map((category, i) => ({
      category,
      mask: [126, 3, 5, 9, 17, 33, 65][i],
      group: 0,
    })),
  );
});
it.each([levels[6], levels[14], hell])(
  "$name returns finite poses and settles exactly after a toss",
  (level) => {
    const board = generate(level).at(-1)!,
      target = layout(board.slice().reverse(), 12, level.hell);
    if (level.id === 15) expect(board).toHaveLength(84);
    const world = new PhysicsWorld(target, board);
    for (let f = 0; f <= 48; f++) {
      const items = world.step(16.67, f / 48);
      expect(
        items.every(
          (p) =>
            Math.hypot(p.x - 180, p.y - 180) < 160 && Number.isFinite(p.angle),
        ),
      ).toBe(true);
      if (f === 48) expect(items).toEqual(target);
    }
  },
);
// Artificial load only. No public level uses these overlapping spawn points.
it.each([100, 150])(
  "stress only, %i simultaneous bodies retain identities",
  (count) => {
    const pieces = generate(hell).flat().slice(0, count);
    const world = new PhysicsWorld(pieces, []);
    for (let i = 0; i < 60; i++) {
      const frame = world.step(16.67, i / 60);
      expect(new Set(frame.map((p) => p.id)).size).toBe(count);
      expect(frame.every((p) => Number.isFinite(p.x + p.y + p.angle))).toBe(
        true,
      );
    }
  },
);

import { it, expect } from "vitest";
import { Physics3D } from "../src/engine3d/Physics3D";
import { generate } from "../src/core/LevelGenerator";
import { levels, makeHellLevel } from "../src/data/levels";
import { Body } from "cannon-es";
it.each([
  levels[0],
  levels[3],
  levels[6],
  levels[9],
  levels[14],
  makeHellLevel(0),
  makeHellLevel(1),
  makeHellLevel(10),
  makeHellLevel(100),
])("$name $layers drops, topples and stays in bounds", (level) => {
  const pieces = generate(level).at(-1)!;
  const sim = new Physics3D(
    level,
    pieces,
    level.id * 100 + level.waves.length - 1,
  );
  while (!sim.ready) sim.tick();
  const all = [...sim.bodies.values()];
  expect(all).toHaveLength(pieces.length);
  const pre = all.map((b) => b.position.y);
  sim.toss(432);
  for (let i = 0; i < 14; i++) sim.tick();
  expect(
    all.some(
      (b, i) => b.position.y > pre[i] + 0.7 && b.angularVelocity.length() > 1,
    ),
  ).toBe(true);
  for (let i = 0; i < 200; i++) sim.tick();
  expect(
    all.every(
      (b) =>
        Math.hypot(b.position.x, b.position.z) < 8 &&
        b.position.y > 0 &&
        b.position.y < 9 &&
        Math.abs(b.quaternion.toArray().reduce((s, x) => s + x * x, 0) - 1) <
          0.001,
    ),
  ).toBe(true);
  if (level.layers === 0)
    expect(
      all.every((b) =>
        all.every((n) => n === b || n.position.distanceTo(b.position) > 3),
      ),
    ).toBe(true);
  else if (pieces.length > 40) {
    const old = all.map((b) => b.position.y);
    for (const [id, b] of sim.bodies) if (b.position.y < 1) sim.remove(id);
    for (let i = 0; i < 90; i++) sim.tick();
    expect(all.some((b, i) => b.position.y < old[i] - 0.5)).toBe(true);
  }
});
it("retains 69 unique bodies on revive", () => {
  const l = makeHellLevel(100),
    [a, b] = generate(l),
    sim = new Physics3D(l, a, 1600);
  while (!sim.ready) sim.tick();
  sim.restore(b.slice(0, 3));
  for (let i = 0; i < 180; i++) sim.tick();
  expect(sim.bodies.size).toBe(69);
  expect(sim.height).toBeLessThan(10);
});

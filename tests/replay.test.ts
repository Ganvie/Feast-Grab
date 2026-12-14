import { it, expect } from "vitest";
import { GameRules } from "../src/core/GameRules";
import { levels, makeHellLevel, type Level } from "../src/data/levels";
import { Board } from "../src/engine3d/Board";
import { vessel } from "../src/engine3d/vessel";
import { Physics3D } from "../src/engine3d/Physics3D";
const shard = import.meta.env.VITE_REPLAY_SHARD;
const release = shard
  ? Array.from({ length: 101 }, (_, i) => i)
      .filter((i) => i % 8 === Number(shard))
      .map(makeHellLevel)
  : [
      ...levels.slice(0, 15),
      ...[0, 1, 5, 10, 49, 50, 89, 90, 100].map(makeHellLevel),
    ];
function run(level: Level) {
  const g = new GameRules(level);
  const rim = vessel(level.theme);
  let now = 0,
    peak = 0;
  const path = [];
  while (g.phase === "dealing") {
    const sim = new Physics3D(level, g.board, g.seed),
      board = new Board(sim, g.board, rim);
    while (!sim.ready) sim.tick();
    g.dispatch({ kind: "ready" }, now);
    const interval = level.hell ? 1100 : 950;
    while (!g.ended && g.board === board.items) {
      for (let i = 0; i < Math.round(interval * 0.06); i++) sim.tick();
      now += interval;
      board.sync("goose", now / 1000);
      const rank = (type: number) =>
        g.dock.filter((d) => d.foodType === type).length;
      const choices = g.board
        .filter((i) => !g.guide || g.guided(i))
        .sort(
          (a, b) =>
            rank(b.foodType) - rank(a.foodType) ||
            sim.bodies.get(b.id)!.position.y - sim.bodies.get(a.id)!.position.y,
        );
      let moved = false;
      for (const item of choices) {
        const target = board.visible(item);
        if (!target) continue;
        const id = board.hit(target.x, target.y)!;
        if (!g.dispatch({ kind: "pick", id, source: "board" }, now).ok) break;
        sim.remove(id);
        path.push({ id, ...target });
        peak = Math.max(peak, g.dock.length);
        moved = true;
        break;
      }
      if (!moved || g.phase.startsWith("lost"))
        throw Error(
          [
            level.id,
            level.layers,
            g.wave,
            g.board.length,
            g.dock.map((d) => d.foodType),
            g.guide,
            g.phase,
          ].join("/"),
        );
    }
  }
  expect(g.phase).toBe("won");
  expect(path.length).toBe(level.waves.reduce((a, b) => a + b));
  expect(peak).toBeLessThan(7);
}
it.each(release)("$name $layers visible 3D no-tool replay", run, 90000);

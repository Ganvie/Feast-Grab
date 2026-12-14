import type { Level } from "../data/levels";
import type { Item } from "./types";
function shuffled<T>(list: T[], seed: number) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function generate(level: Level) {
  const groups = Array.from(
    { length: level.waves.reduce((a, b) => a + b) / 3 },
    (_, i) => level.menu[i % level.menu.length],
  );
  let id = 0;
  const total = groups.length * 3;
  return level.waves.map((size, w) => {
    const seed = level.id * 100 + w;
    const batch = groups.splice(0, size / 3);
    const path: number[] = [];
    if (level.id === 1)
      for (const food of batch.splice(0, 2)) path.push(food, food, food);
    if (level.id >= 7 && batch.length >= 4) {
      // Rotate through the whole menu before repeating a group. Keep the
      // banquet special visible, without putting all its copies on top.
      const order = shuffled([...new Set(batch)], seed * 97);
      if (
        level.id === 15 &&
        w === level.waves.length - 1 &&
        order.includes(21)
      ) {
        const goose = order.indexOf(21);
        [order[0], order[goose]] = [order[goose], order[0]];
      }
      const mixed: number[] = [];
      while (batch.length) {
        for (const food of order) {
          const at = batch.indexOf(food);
          if (at >= 0) mixed.push(...batch.splice(at, 1));
        }
      }
      // Hold four different ingredients open. Promote one single to a
      // pair just before closing the previous pair with the seventh slot.
      path.push(...mixed.slice(0, 4), mixed[0]);
      for (let i = 0; i < mixed.length; i++) {
        if (i + 1 < mixed.length) path.push(mixed[i + 1]);
        path.push(mixed[i]);
        if (i + 4 < mixed.length) path.push(mixed[i + 4]);
      }
    }
    // Early levels release three groups at a time.
    while (batch.length) {
      const block = batch.splice(0, 3);
      path.push(
        ...block,
        ...shuffled(block, seed + id),
        ...shuffled(block, seed + path.length),
      );
    }
    return path.reverse().map((foodType, i): Item => ({
      foodType,
      layer: Math.floor((level.hell ? id / total : i / size) * level.layers),
      id: ++id,
    }));
  });
}

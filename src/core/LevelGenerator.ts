import type { Level } from "../data/levels";
import type { Item, Pose } from "./types";

function shuffled<T>(list: T[], seed: number) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// A close-packed centre and two staggered rings. Each plane turns independently
// so the outer edges overlap and the gaps in the upper planes show food below.
function pose(slot: number, layer: number, seed: number, hell: boolean): Pose {
  const a =
    seed * 0.71 +
    layer * (hell ? 0.79 : 0.72) +
    ((slot < 12 ? slot : 2 * (slot - 12) + 0.5) * Math.PI) / 6;
  const radius = slot === 18 ? 0 : slot < 12 ? 122 : 61;
  const drift = seed * 3.7 + layer * 2.3;
  return {
    slot,
    layer,
    x: 180 + radius * Math.cos(a) + 4 * Math.cos(drift),
    y: 180 + radius * Math.sin(a) + 4 * Math.sin(drift) - layer * 0.6,
    angle: Math.sin(seed + slot * 18 + layer * 9) * 0.88,
  };
}

export function layout(
  ids: Pick<Item, "id" | "foodType">[],
  seed: number,
  hell: boolean,
  planes = hell ? 6 : Math.max(3, Math.min(6, Math.ceil(ids.length / 15))),
): Item[] {
  if (ids.length > planes * 19)
    throw new RangeError("Too many pieces for available slots");
  let start = 0;
  return Array.from({ length: planes }, (_, layer) => {
    const remaining = planes - layer;
    // Keep some vacancies at the top for undo/revive and expose the middle tier.
    const count = Math.min(
      19,
      Math.ceil((ids.length - start) / remaining) +
        Number(remaining > 1 && ids.length >= planes * 10),
    );
    const key = seed * 237 + layer * 701;
    const inner = shuffled([12, 13, 14, 15, 16, 17, 18], key).slice(
      0,
      Math.min(7, Math.ceil(count * 0.44)),
    );
    const outer = shuffled(
      Array.from({ length: 12 }, (_, i) => i),
      key + 47,
    ).slice(0, count - inner.length);
    const slots = shuffled([...inner, ...outer], key + 83);
    const part = ids.slice(start, start + count);
    start += count;
    return part.map((item, i) => ({
      ...item,
      ...pose(slots[i], layer, seed, hell),
    }));
  }).flat();
}
export function restore(
  board: Item[],
  returned: Item[],
  seed: number,
  hell = false,
) {
  const top = Math.max(2, ...board.map((b) => b.layer));
  const free = Array.from({ length: 19 }, (_, i) => i).filter(
    (s) => !board.some((b) => b.layer === top && b.slot === s),
  );
  if (free.length < returned.length)
    return layout([...board, ...returned], seed, hell, top + 1);
  return board.concat(
    returned.map((item, i) => ({ ...item, ...pose(free[i], top, seed, hell) })),
  );
}

export function generate(level: Level) {
  const groups = Array.from(
    { length: level.waves.reduce((a, b) => a + b) / 3 },
    (_, i) => level.menu[i % level.menu.length],
  );
  let id = 0;
  return level.waves.map((size, w) => {
    const seed = level.id * 100 + w;
    const batch = groups.splice(0, size / 3);
    const path: number[] = [];
    if (level.id === 1)
      for (const food of batch.splice(0, 2)) path.push(food, food, food);
    if (level.id >= 7) {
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
    return layout(
      path.reverse().map((foodType) => ({ id: ++id, foodType })),
      seed,
      level.hell,
      level.id <= 2 ? 3 : level.id <= 5 ? 4 : level.id <= 10 ? 5 : 6,
    );
  });
}

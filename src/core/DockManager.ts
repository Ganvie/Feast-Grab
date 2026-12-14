import type { Item } from "./types";
export function insert(dock: Item[], item: Item) {
  const alike = dock.filter((d) => d.foodType === item.foodType);
  const index = alike.length
    ? dock.lastIndexOf(alike[alike.length - 1]) + 1
    : dock.length;
  dock.splice(index, 0, item);
  return {
    index,
    cleared: alike.length === 2 ? dock.splice(index - 2, 3) : [],
  };
}
export function magnetTarget(dock: Item[], board: Item[]) {
  for (const count of dock.length ? [2, 1] : [0]) {
    for (const foodType of new Set(
      (dock.length ? dock : board).map((d) => d.foodType),
    )) {
      const same = dock.filter((d) => d.foodType === foodType);
      if (same.length !== count) continue;
      const batch = same.concat(
        board.filter((d) => d.foodType === foodType).slice(0, 3 - count),
      );
      if (batch.length === 3) return batch;
    }
  }
  return [];
}

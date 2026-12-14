import { contours } from "../data/foods";
import type { Item, Point } from "./types";
export function contains(type: number, x: number, y: number) {
  const { points, holes } = contours[type];
  if (holes.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 < r * r))
    return false;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
      inside = !inside;
  }
  return inside;
}
// Drawing, hit testing and coverage share the same projected dimensions.
export const layerScale = (layer: number) => 1 + layer * 0.02;
export function hit(board: Item[], point: Point) {
  for (let i = board.length - 1; i >= 0; i--) {
    const item = board[i],
      dx = point.x - item.x,
      dy = point.y - item.y;
    const scale = layerScale(item.layer);
    if (dx * dx + dy * dy > (36 * scale) ** 2) continue;
    const c = Math.cos(item.angle),
      s = Math.sin(item.angle);
    if (
      contains(
        item.foodType,
        (dx * c + dy * s) / scale,
        (dy * c - dx * s) / scale,
      )
    )
      return item;
  }
}
export function globalPoint(item: Item, x: number, y: number) {
  const c = Math.cos(item.angle),
    s = Math.sin(item.angle);
  return {
    x: item.x + (x * c - y * s) * layerScale(item.layer),
    y: item.y + (x * s + y * c) * layerScale(item.layer),
  };
}
export const target = (item: Item) =>
  globalPoint(
    item,
    item.foodType === 8 ? 7 : contours[item.foodType].holes.length ? 17 : 0,
    item.foodType === 8 ? 4 : 0,
  );
const samples = contours.map((_, type) => {
  const list: Point[] = [];
  for (let y = -28; y <= 28; y += 4)
    for (let x = -30; x <= 30; x += 4)
      if (contains(type, x, y)) list.push({ x, y });
  return list;
});
export function coverage(board: Item[], i: number) {
  const item = board[i],
    above = board
      .slice(i + 1)
      .filter((p) => (p.x - item.x) ** 2 + (p.y - item.y) ** 2 < 80 ** 2);
  if (!above.length) return 0;
  const pts = samples[item.foodType];
  return (
    pts.filter((p) => hit(above, globalPoint(item, p.x, p.y))).length /
    pts.length
  );
}
export const fog = (hell: boolean, layer: number, ratio: number) =>
  hell && layer <= 3 && ratio >= 0.55;

import type { GameRules } from "../core/GameRules";
import type { FoodStyle } from "../data/foods";
import { readTheme, type UiTheme } from "../data/themes";
import { platform } from "../platform/platform";
const key = "feast-grab.v1";
export function fresh() {
  return {
    version: 1,
    theme: "cozy" as UiTheme,
    foodStyle: "model3d" as FoodStyle,
    stars: Array<number>(15).fill(0),
    collection: [] as number[],
    sound: true,
    haptic: true,
    shake: false,
    hell: { groups: 0, wins: 0, fastest: 0, combo: 0 },
  };
}
export type Save = ReturnType<typeof fresh>;
export async function loadSave(): Promise<Save> {
  try {
    const data: Save = JSON.parse((await platform.read(key)) ?? "null");
    const valid = (n: number) => Number.isInteger(n) && n >= 0;
    if (
      data.version === 1 &&
      [data.sound, data.haptic, data.shake].every(
        (x) => typeof x === "boolean",
      ) &&
      data.stars.length === 15 &&
      data.stars.every((x) => valid(x) && x <= 3) &&
      data.collection.every((x) => valid(x) && x < 22) &&
      [data.hell.groups, data.hell.wins, data.hell.combo].every(valid) &&
      Number.isFinite(data.hell.fastest) &&
      data.hell.fastest >= 0
    )
      return {
        ...data,
        theme: readTheme(data.theme),
        foodStyle: data.foodStyle === "cartoon" ? "cartoon" : "model3d",
      };
  } catch {
    /* Missing, inaccessible or damaged storage. */
  }
  return fresh();
}
let writes = Promise.resolve();
export function persist(save: Save) {
  writes = writes
    .then(() => platform.write(key, JSON.stringify(save)))
    .catch(() => {});
  return writes;
}
export function record(save: Save, g: GameRules, preview: boolean): Save {
  if (preview) return save;
  if (g.level.hell) {
    if (!g.ended) return save;
    const h = save.hell,
      win = g.phase === "won";
    return {
      ...save,
      hell: {
        groups: Math.max(g.groups, h.groups),
        combo: Math.max(h.combo, g.maxCombo),
        wins: h.wins + Number(win),
        fastest: win ? Math.min(h.fastest || Infinity, g.elapsed) : h.fastest,
      },
    };
  }
  const stars = save.stars.slice(),
    idx = g.level.id - 1;
  stars[idx] = Math.max(stars[idx], g.rating);
  return {
    ...save,
    stars,
    collection: [
      ...new Set([...save.collection, ...g.cleared.map((i) => i.foodType)]),
    ],
  };
}

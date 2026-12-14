import type { GameRules } from "../core/GameRules";
import type { FoodStyle } from "../data/foods";
import { defaultHellLayers, validLayers, recordKey } from "../data/levels";
import { readTheme, type UiTheme } from "../data/themes";
import { platform } from "../platform/platform";
type Stats = { groups: number; wins: number; fastest: number; combo: number };
const key = "feast-grab.v1";
export function fresh() {
  return {
    version: 2,
    hellRecords: {} as Record<string, Stats>,
    theme: "cozy" as UiTheme,
    foodStyle: "goose" as FoodStyle,
    hellLayers: defaultHellLayers,
    bestHellLayers: 0,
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
      [1, 2].includes(data.version) &&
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
        version: 2,
        hellRecords: Object.fromEntries(
          Object.entries(data.hellRecords ?? {}).filter(
            ([k, h]) =>
              /^v2-(0|[1-9]\d?|100)$/.test(k) &&
              h &&
              [h.groups, h.combo, h.wins].every(valid) &&
              Number.isFinite(h.fastest) &&
              h.fastest >= 0,
          ),
        ),
        theme: readTheme(data.theme),
        hellLayers: validLayers(data.hellLayers)
          ? data.hellLayers
          : defaultHellLayers,
        bestHellLayers: validLayers(data.bestHellLayers)
          ? data.bestHellLayers
          : 0,
        foodStyle:
          data.foodStyle === "cartoon" || data.foodStyle === "model3d"
            ? data.foodStyle
            : "goose",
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
    const win = g.phase === "won",
      k = recordKey(g.level.layers);
    const update = (h: Stats) => ({
      groups: Math.max(g.groups, h.groups),
      combo: Math.max(h.combo, g.maxCombo),
      wins: h.wins + Number(win),
      fastest: win ? Math.min(h.fastest || Infinity, g.elapsed) : h.fastest,
    });
    return {
      ...save,
      bestHellLayers: win
        ? Math.max(save.bestHellLayers, g.level.layers)
        : save.bestHellLayers,
      hell: update(save.hell),
      hellRecords: {
        ...save.hellRecords,
        [k]: update(save.hellRecords[k] ?? fresh().hell),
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

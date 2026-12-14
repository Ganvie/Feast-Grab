export const chapters = [
  "早茶蒸笼",
  "热辣火锅",
  "深夜烧烤",
  "和风料理",
  "满汉全席",
  "魔鬼后厨",
];
export interface Level {
  id: number;
  name: string;
  theme: number;
  limit: number;
  waves: number[];
  menu: number[];
  hell: boolean;
  layers: number;
  bonusSeconds: number;
}
const menus = [
  [0, 1, 2, 3, 4, 5, 6, 7],
  [8, 9, 10, 11, 1, 2, 4, 7, 0, 5, 6],
  [12, 13, 14, 15, 9, 6, 7, 11, 4, 3, 8, 10, 2],
  [16, 17, 18, 19, 5, 1, 4, 9, 8, 7, 20, 2, 0, 11, 3],
  [20, 17, 14, 0, 2, 5, 7, 8, 9, 11, 12, 13, 16, 18, 19, 15, 1, 21],
  Array.from({ length: 22 }, (_, i) => i),
];
const specs: [string, number, number, number[]][] = [
  ["广式初体验", 4, 90, [24]],
  ["一盅两件", 6, 110, [48]],
  ["茶楼早高峰", 8, 130, [66]],
  ["番茄清汤锅", 8, 125, [54, 24]],
  ["鸳鸯沸腾", 10, 140, [54, 42]],
  ["九宫格挑战", 11, 150, [60, 54]],
  ["巷口炭火", 10, 145, [60, 54]],
  ["滋滋冒油", 12, 160, [66, 66]],
  ["夜市大排档", 13, 175, [51, 48, 51]],
  ["深夜食堂", 12, 170, [51, 48, 51]],
  ["筑地海鲜船", 14, 185, [66, 36, 66]],
  ["祭典屋台", 15, 200, [66, 54, 66]],
  ["御膳前菜", 15, 210, [66, 66, 66]],
  ["山珍海味", 16, 220, [54, 54, 54, 54]],
  ["烧鹅压轴宴", 18, 235, [60, 60, 60, 60]],
];
export const minHellLayers = 0,
  maxLayers = 100,
  defaultHellLayers = 10;
export const validLayers = (n: number) =>
  Number.isInteger(n) && n >= minHellLayers && n <= maxLayers;
const layers = [3, 5, 6, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10];
export const levels: Level[] = specs.map(([name, count, limit, waves], i) => ({
  id: i + 1,
  name,
  theme: Math.floor(i / 3),
  limit,
  waves,
  menu: menus[Math.floor(i / 3)].slice(0, count),
  hell: false,
  bonusSeconds: 0,
  layers: layers[i],
}));

export function makeHellLevel(layers = defaultHellLayers): Level {
  if (!validLayers(layers)) throw new RangeError("层数应为 0 到 100 的整数");
  const size =
    layers === 0
      ? 6
      : Math.min(66, 18 + 3 * Math.round(((layers - 1) * 16) / 9));
  const count = layers === 0 ? 11 : layers < 50 ? 4 : layers < 90 ? 5 : 6;
  return {
    id: 16,
    name: "魔鬼后厨",
    hell: true,
    theme: 5,
    menu: menus[5],
    layers,
    waves: Array(count).fill(size),
    limit: layers >= 90 ? 95 : 85,
    bonusSeconds: layers >= 50 ? 3 : 2.5,
  };
}
export const hell = makeHellLevel();
levels.push(hell);
export const groupsOf = (level: Level) =>
  level.waves.reduce((sum, n) => sum + n, 0) / 3;
export const recordKey = (layers: number) => "v2-" + layers;

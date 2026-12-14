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
  ["夜市大排档", 13, 175, [75, 75]],
  ["深夜食堂", 12, 170, [75, 75]],
  ["筑地海鲜船", 14, 185, [66, 36, 66]],
  ["祭典屋台", 15, 200, [66, 54, 66]],
  ["御膳前菜", 15, 210, [72, 54, 72]],
  ["山珍海味", 16, 220, [72, 72, 72]],
  ["烧鹅压轴宴", 18, 235, [78, 78, 84]],
  ["魔鬼后厨", 22, 85, [66, 66, 66, 66]],
];
export const levels: Level[] = specs.map(([name, count, limit, waves], i) => ({
  id: i + 1,
  name,
  theme: Math.floor(i / 3),
  limit,
  waves,
  menu: menus[Math.floor(i / 3)].slice(0, count),
  hell: i === 15,
}));
export const hell = levels[15];
export const hellGroups = hell.waves.reduce((sum, n) => sum + n, 0) / 3;
export const hellBonusSeconds = 2.5;

export type FoodStyle = "model3d" | "cartoon";
// Coordinates use a 60-unit sprite, centred at the food's origin.
export const foods = [
  ["叉烧包", "round", "#ffe9bc"],
  ["虾饺", "slice", "#ffafa0"],
  ["烧卖", "roll", "#ffc12f"],
  ["蛋挞", "round", "#ffaf32"],
  ["抹茶团", "round", "#8ccb55"],
  ["紫薯卷", "roll", "#b18ae2"],
  ["糖环", "ring", "#ed9663"],
  ["西瓜", "slice", "#ff5552"],
  ["藕片", "ring", "#ffdda9"],
  ["香菇", "round", "#a35633"],
  ["鱼丸", "round", "#ffe8bd"],
  ["肥牛卷", "roll", "#ff7068"],
  ["羊肉串", "stick", "#d67430"],
  ["烤玉米", "stick", "#ffcd25"],
  ["鸡翅", "slice", "#e88032"],
  ["青椒串", "stick", "#76be49"],
  ["三文鱼寿司", "roll", "#ff7752"],
  ["海苔饭团", "slice", "#fff7dc"],
  ["鳗鱼寿司", "roll", "#8c4834"],
  ["甜甜圈", "ring", "#ff83aa"],
  ["荷包蛋", "round", "#fffbea"],
  ["脆皮烧鹅", "slice", "#c8521d"],
] as const;
export const holes = (type: number): number[][] =>
  type === 8
    ? [
        [0, 0, 4],
        ...Array.from({ length: 6 }, (_, i) => [
          14 * Math.cos((i * Math.PI) / 3),
          14 * Math.sin((i * Math.PI) / 3),
          4,
        ]),
      ]
    : foods[type][1] === "ring"
      ? [[0, 0, 10]]
      : [];
export function outline(type: number): number[][] {
  const shape = foods[type][1];
  if (shape === "slice") {
    if (type === 21)
      return [
        [-28, 3],
        [-24, -10],
        [-12, -16],
        [2, -14],
        [12, -20],
        [12, -26],
        [23, -26],
        [28, -20],
        [21, -15],
        [20, -5],
        [25, 6],
        [19, 16],
        [8, 18],
        [6, 24],
        [-2, 24],
        [-4, 19],
        [-18, 18],
        [-22, 11],
      ];
    if (type === 1)
      return [
        [-28, 9],
        [-26, -3],
        [-18, -15],
        [-8, -19],
        [2, -16],
        [11, -19],
        [22, -12],
        [28, 0],
        [28, 10],
        [18, 18],
        [-15, 18],
      ];
    if (type === 14)
      return [
        [-28, 8],
        [-18, -10],
        [-9, -19],
        [4, -19],
        [15, -10],
        [28, -12],
        [24, 1],
        [14, 15],
        [-3, 21],
        [-20, 20],
      ];
    return [
      [-27, 14],
      [-6, -23],
      [0, -26],
      [7, -23],
      [27, 14],
      [25, 20],
      [13, 24],
      [-14, 24],
      [-25, 21],
    ];
  }
  const [w, h, p] =
    shape === "stick"
      ? [31, 12, 0.48]
      : shape === "roll"
        ? [26, 21, 0.58]
        : [26, 26, 1];
  const power = (x: number) => Math.sign(x) * Math.abs(x) ** p;
  return Array.from({ length: 48 }, (_, i) => [
    w * power(Math.cos((i * Math.PI) / 24)),
    h * power(Math.sin((i * Math.PI) / 24)),
  ]);
}
export const contours = foods.map((_, i) => ({
  points: outline(i),
  holes: holes(i),
}));

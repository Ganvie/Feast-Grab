// Half extents in model space, with the origin under the dish.
export const profiles = [
  [1, 0.72, 1],
  [0.76, 0.55, 1.1],
  [0.82, 0.73, 0.82],
  [1, 0.48, 1],
  [0.87, 0.8, 0.87],
  [0.78, 0.74, 1],
  [1, 0.4, 1],
  [0.9, 0.54, 1],
  [1, 0.37, 1],
  [0.96, 0.64, 0.96],
  [0.85, 0.82, 0.85],
  [0.74, 0.65, 1.07],
  [0.55, 0.49, 1.3],
  [0.63, 0.63, 1.24],
  [0.73, 0.54, 1.15],
  [0.57, 0.5, 1.3],
  [0.88, 0.58, 1.23],
  [0.92, 0.65, 0.91],
  [0.84, 0.59, 1.22],
  [1, 0.47, 1],
  [1, 0.35, 1.04],
  [1, 0.84, 1.21],
];
export const scaleOf = (type: number) =>
  type === 21 ? 1 : type >= 12 && type <= 15 ? 0.94 : 0.89;
export const centerOf = (type: number) => profiles[type][1] + 0.09;
export const radius = 6.25;
export function rimPoint(theme: number, a: number, r = radius) {
  const x = Math.sin(a),
    z = Math.cos(a);
  const k = theme === 2 ? Math.pow(x ** 6 + z ** 6, -1 / 6) : 1;
  return { x: x * k * r, z: z * k * r * (theme === 3 ? 0.86 : 1) };
}

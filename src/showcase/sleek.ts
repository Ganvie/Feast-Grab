import * as T from "three";
import { Sculpt, surface, tau, mix } from "./sculpt";
const { sin, cos, PI } = Math;
const white = "#fcfffe";

export function sleekNeck(s: Sculpt, neck: T.Group, height: number) {
  // Sweep from the breast into a narrow S bend and flare again at the head.
  const profile = new T.CatmullRomCurve3([
    // Each point controls forward offset, height and neck radius.
    new T.Vector3(-0.19, -0.435, 0.001),
    new T.Vector3(-0.12, -0.32, 0.309),
    new T.Vector3(-0.021, -0.138, 0.394),
    new T.Vector3(0.092, 0.12, 0.364),
    new T.Vector3(0.218, 0.4, 0.252),
    new T.Vector3(0.157, 0.61, 0.201),
    new T.Vector3(0.086, 0.8, 0.164),
    new T.Vector3(0.169, 1.005, 0.154),
    new T.Vector3(0.322, height - 0.132, 0.167),
    new T.Vector3(0.408, height, 0.18),
  ]);
  s.add(
    neck,
    surface(40, 42, (a, j) => {
      const p = profile.getPoint(j / 42);
      return [p.z * sin(a), p.y, p.x + p.z * cos(a), white];
    }),
  );
}

export function plumage(s: Sculpt, food: number) {
  const base = [0.66, 0.53, 0.595, 0.81][food];
  // Curled flight feathers and pointed white tail extend beyond the food.
  for (const side of [-1, 0, 1]) {
    const tail = surface(22, 18, (a, j) => {
      const t = j / 18,
        r = 0.23 * sin(PI * t) ** 0.68 * (1.41 - t);
      return [
        sin(a) * r + side * 0.158 * t,
        0.84 * t * t * (1 - 0.29 * Math.abs(side)),
        cos(a) * r - 0.72 * t,
        white,
      ];
    });
    s.add(s.body, tail, undefined, [
      0,
      base,
      food === 2 ? -1 : food === 3 ? -0.91 : -0.8,
    ]);
  }
  s.oval(
    s.body,
    white,
    [0, 0.38, 0],
    [0.758, 0.265, food === 2 ? 1.17 : 0.947],
    undefined,
    "base",
    32,
  );
}

export function sleekWing(s: Sculpt, wing: T.Group, side: number) {
  const feather = surface(32, 26, (a, j) => {
    const t = j / 26;
    const r = sin(PI * t) ** 0.7 * (1.27 - 0.69 * t);
    const relief = Math.max(0, -cos(a * 8)) ** 3 * t * r * 0.025;
    return [
      side * 0.069 + (0.248 * r - relief) * sin(a),
      -0.15 + 0.33 * t * t + 0.338 * r * cos(a),
      -1.15 * t + 0.28,
      mix(white, "#b6c7d0", relief * 18),
    ];
  });
  s.add(wing, feather);
}

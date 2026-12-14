import * as T from "three";
import { Sculpt, surface, tau, mix, type XYZ } from "../showcase/sculpt";
import { rimPoint } from "./profile";
const { sin, cos, PI } = Math;
const palettes = [
  ["#ca7625", "#ffd47c", "#90401b", "#e29840"],
  ["#9e401c", "#ffd277", "#62231e", "#c5240b"],
  ["#39333b", "#8b8081", "#241927", "#443338"],
  ["#ad5831", "#ffbc68", "#72321d", "#eda655"],
  ["#fffaf5", "#ffffff", "#1b53ae", "#bfddf4"],
  ["#38202c", "#fc8225", "#250e27", "#960f13"],
];
export function vessel(k: number) {
  const [body, rim, edge, floor] = palettes[k],
    s = new Sculpt(4),
    g = s.body;
  const hot = k === 1 || k === 5,
    porcelain = k === 4;
  const at = (a: number, y: number, r: number): XYZ => {
    const { x, z } = rimPoint(k, a, r);
    return [x, y, z];
  };
  const band = (r: number, y: number, h: number, c: string) =>
    s.add(
      g,
      surface(120, 8, (a, j) => {
        const t = (j * tau) / 8;
        return [...at(a, y + h * sin(t), r + h * cos(t)), c];
      }),
    );
  const lip = k === 2 ? 0.3 : k === 3 ? 0.47 : 0.69;
  const rows: [number, number, string][] = [
    [0.001, -0.62, edge],
    [5.85, -0.62, edge],
    [6.27, -0.54, body],
    [6.59, -0.22, body],
    [6.78, lip - 0.13, body],
    [6.8, lip, rim],
    [6.72, lip + 0.11, rim],
    [6.39, lip + 0.11, body],
    [6.27, lip, body],
    [6.15, 0, edge],
    [6.1, -0.04, floor],
    [0.001, -0.04, floor],
  ];
  s.add(
    g,
    surface(120, rows.length - 1, (a, j) => {
      const [r, y, c] = rows[j];
      return [
        ...at(a, y, r),
        mix(c, edge, k === 0 ? 0.08 + 0.08 * cos(a * 40) : 0.03),
      ];
    }),
  );
  band(6.78, lip, 0.086, porcelain ? edge : rim);
  band(6.36, lip + 0.078, 0.054, porcelain ? "#cca14d" : rim);
  band(6.54, -0.25, 0.073, edge);
  if (k === 0 || k === 3 || k === 2) {
    for (let i = -11; i <= 11; i++) {
      const z = i * 0.519;
      const half =
        k === 2
          ? 6.15
          : Math.sqrt(Math.max(0, 37 - (z / (k === 3 ? 0.86 : 1)) ** 2));
      if (half <= 0) continue;
      s.add(
        g,
        new T.BoxGeometry(2 * half, 0.077, 0.469),
        k === 2 ? (i % 3 ? "#342e31" : "#2b2829") : i % 2 ? rim : floor,
        [0, -0.042, z],
      );
      if (k === 2)
        s.add(
          g,
          new T.BoxGeometry(2 * half, 0.081, 0.048),
          i % 3 ? "#655658" : "#e75223",
          [0, 0, z - 0.18],
        );
      if (k === 0 || k === 3)
        for (const dx of [-1, 1])
          s.oval(
            g,
            body,
            [dx * half * 0.58, 0.003, z],
            [0.066, 0.013, 0.067],
            undefined,
            "base",
            6,
          );
    }
  }
  if (k === 0) {
    for (let i = 0; i < 56; i++) {
      const a = (tau * i) / 56;
      s.add(
        g,
        new T.BoxGeometry(0.61, 0.72, 0.085),
        i % 2 ? body : floor,
        at(a, 0.223, 6.72),
        [0, a, 0.12],
      );
      s.stroke(
        g,
        i % 2 ? body : rim,
        [
          at(a - 0.057, lip + 0.1, 6.71),
          at(a, lip + 0.158, 6.54),
          at(a + 0.057, lip + 0.12, 6.39),
        ],
        0.051,
      );
    }
    band(6.77, 0.015, 0.089, rim);
  }
  if (porcelain) {
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32;
      for (let j = -1; j <= 1; j++)
        s.oval(
          g,
          edge,
          at(a + j * 0.028, lip + 0.116, 6.55),
          [0.119, 0.017, 0.063],
          [0, a + j * 0.92, 0],
          "base",
          8,
        );
      s.stroke(
        g,
        edge,
        [
          at(a - 0.102, 0.33, 6.751),
          at(a, 0.025, 6.72),
          at(a + 0.102, 0.33, 6.751),
        ],
        0.05,
      );
    }
    for (let i = 1; i <= 3; i++) band(5 + i * 0.27, -0.023, 0.022, edge);
  }
  if (hot || k === 2 || k === 3) {
    for (const sign of [-1, 1]) {
      const pts: XYZ[] = [
        [6.29 * sign, 0.1, -1.47],
        [7 * sign, 0.52, -1.26],
        [7.14 * sign, 0.6, 0],
        [7 * sign, 0.52, 1.26],
        [6.29 * sign, 0.1, 1.47],
      ];
      s.stroke(g, edge, pts, 0.236);
      s.stroke(g, k === 2 ? "#a5502f" : rim, pts.slice(1, 4), 0.21);
    }
  }
  if (hot) {
    for (let i = 0; i < 95; i++) {
      const a = i * 2.4,
        r = 6 * Math.sqrt(i / 95);
      s.oval(
        g,
        i % 4 ? "#f2540c" : "#ffb429",
        at(a, -0.056, r),
        [0.09 + (i % 7) * 0.023, 0.101, 0.13 + (i % 5) * 0.04],
        [0, a, 0],
        "base",
        7,
      );
    }
    for (let i = 0; i < 30; i++) {
      const a = (i * tau) / 30;
      s.oval(
        g,
        "#ffae36",
        at(a, lip + 0.102, 6.56),
        [0.084, 0.061, 0.084],
        undefined,
        "base",
        8,
      );
      if (k === 5)
        for (let j = 0; j < 2; j++) {
          const h = 0.58 + 0.83 * sin(a * 7) ** 2 + 0.27 * j;
          s.add(
            g,
            surface(9, 6, (v, l) => {
              const t = l / 6,
                r = 0.417 * (1 - t) ** 0.85;
              return [
                ...at(
                  a + 0.043 * t * t + 0.05 * j + 0.145 * r * sin(v),
                  lip - 0.29 + h * t,
                  6.84 + 0.5 * r * cos(v) + 0.45 * t * (1 + 0.31 * cos(5 * a)),
                ),
                mix("#e02b00", "#ffce27", t),
              ];
            }),
          );
        }
    }
  }
  const shell = s.bake().body.children[0] as T.Mesh;
  shell.material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: k === 0 ? 0.72 : 0.39,
    side: T.DoubleSide,
  });
  shell.receiveShadow = true;
  return shell;
}

import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Sculpt, mix, surface, tau, type XYZ } from "../showcase/sculpt";
import { dishes3D } from "../showcase/food";
const { sin, cos, PI, abs, sqrt } = Math;
const cream = "#fff1cc",
  char = "#672211";

export function meal(type: number, compact: boolean) {
  const s = new Sculpt(2, compact),
    b = s.body;
  const n = compact ? 24 : 64;
  const oval = (c: string, at: XYZ, size: XYZ, rot?: XYZ, k = 16) =>
    s.oval(b, c, at, size, rot, "base", k);
  const box = (c: string, at: XYZ, size: XYZ, r: number, rot?: XYZ) =>
    s.add(b, new RoundedBoxGeometry(...size, compact ? 1 : 3, r), c, at, rot);
  const line = (c: string, points: XYZ[], r: number) =>
    s.stroke(b, c, points, r);
  const torus = (c: string, at: XYZ, r: number, t: number, h: number) =>
    s.add(
      b,
      new T.TorusGeometry(r, t, compact ? 8 : 20, n).scale(1, 1, h),
      c,
      at,
      [PI / 2, 0, 0],
    );
  function petal(x: number, y: number, z: number) {
    for (let j = 0; j < 3; j++)
      oval(
        j === 1 ? "#227347" : "#85bd25",
        [x + 0.13 * (j - 1), y, z],
        [0.092, 0.045, 0.24],
        [0.14, 0.87 * (j - 1), 0.24],
      );
  }
  // Edible cross sections with real through-holes.
  function slice(
    points: number[][],
    color: string,
    y: number,
    h: number,
    holes: number[][] = [],
  ) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)));
    for (const [x, z, r] of holes) {
      const cut = new T.Path();
      cut.absarc(x, z, r, 0, tau, false);
      shape.holes.push(cut);
    }
    s.add(
      b,
      new T.ExtrudeGeometry(shape, {
        depth: h,
        curveSegments: compact ? 6 : 12,
        bevelThickness: 0.055,
        bevelSize: 0.042,
        bevelSegments: compact ? 2 : 4,
      }),
      color,
      [0, y, 0],
      [-PI / 2, 0, 0],
    );
  }
  const circle = (r: number, k = n) =>
    Array.from({ length: k }, (_, i) => [
      r * sin((i * tau) / k),
      r * cos((i * tau) / k),
    ]);
  switch (type) {
    case 0:
    case 3:
    case 16:
    case 21:
      dishes3D[[0, 3, 16, 21].indexOf(type)](s);
      break;
    case 1: {
      // Har gow with pink filling behind scalloped translucent-looking pleats.
      oval("#ff9c6c", [0, 0.55, 0], [0.78, 0.44, 1.08], undefined, 26);
      for (let i = 0; i < 10; i++) {
        const a = (i / 9) * 2 - 1,
          f = sqrt(1 - 0.75 * a * a);
        oval(
          i % 2 ? "#fff1dd" : "#ffdcc0",
          [0.04 * cos(3 * a), 0.63, 0.92 * a],
          [0.758 * f, 0.56 * f, 0.238],
          [0.42 * a, 0, 0.06 * i - 0.28],
          20,
        );
        line(
          cream,
          [
            [-0.61 * f, 0.9 * f, 0.92 * a],
            [0, 0.63 + 0.55 * f, 0.94 * a],
            [0.54 * f, 0.91 * f, 0.9 * a],
          ],
          0.032,
        );
      }
      petal(0, 1.19, 0);
      break;
    }
    case 2: {
      s.add(
        b,
        surface(compact ? 48 : 120, 8, (a, j) => {
          const r =
            [0.001, 0.59, 0.76, 0.78, 0.71, 0.79, 0.83, 0.69, 0.54][j] +
            (j > 2 ? 0.09 * cos(12 * a) : 0);
          return [
            sin(a) * r,
            [0.13, 0.13, 0.24, 0.51, 0.83, 1.13, 1.33, 1.27, 1.04][j] +
              (j > 4 ? 0.077 * sin(6 * a) : 0),
            cos(a) * r,
            mix("#ffce3c", "#db6508", 0.38 + 0.33 * cos(a * 12)),
          ];
        }),
      );
      oval("#cd7132", [0, 1.18, 0], [0.67, 0.24, 0.67]);
      for (let i = 0; i < 20; i++) {
        const a = 2.4 * i,
          r = 0.116 * sqrt(i);
        oval(
          ["#ff8410", "#ed4413", "#ffad10"][i % 3],
          [r * sin(a), 1.4 - r * r * 0.3, r * cos(a)],
          [0.14, 0.125, 0.14],
          undefined,
          9,
        );
      }
      petal(0.2, 1.51, 0);
      break;
    }
    case 4:
    case 10:
    case 9: {
      const green = type === 4,
        cap = type === 9;
      if (cap) oval("#ffe2a6", [0, 0.44, 0], [0.48, 0.39, 0.47]);
      const count = compact ? 12 : 32;
      s.add(
        b,
        surface(n, count, (a, j) => {
          const t = (j * PI) / count - PI / 2,
            r = (cap ? 0.99 : 0.87) * cos(t),
            x = r * sin(a),
            z = r * cos(a);
          const star =
            cap && t > 0
              ? Math.max(0, 1 - abs(sin(3 * a)) * r * 9 - r * r * 1.33)
              : 0;
          return [
            x,
            (cap ? 0.84 : 0.89) + (cap ? 0.51 : 0.8) * sin(t) - 0.115 * star,
            z,
            cap
              ? mix(
                  t < -0.42 ? "#ffc58b" : "#753019",
                  "#fff0bc",
                  star * 3 + 0.14 * sin(a * 11 + t),
                )
              : mix(
                  green ? "#91bd32" : "#fff4dc",
                  green ? "#236519" : "#dfa566",
                  0.29 - 0.29 * sin(t) + 0.1 * sin(14 * a) * sin(t * 18),
                ),
          ];
        }),
      );
      if (!cap) {
        for (let i = 0; i < (compact ? 19 : 56); i++) {
          const a = i * 2.4,
            t = 0.1 + (i % 13) * 0.106;
          oval(
            green ? (i % 2 ? "#d6e283" : "#418719") : i % 2 ? char : "#ec8e3c",
            [
              0.87 * sin(a) * cos(t),
              0.89 + 0.8 * sin(t),
              0.87 * cos(a) * cos(t),
            ],
            [0.029, 0.031, 0.043],
            [0, a, t],
            7,
          );
        }
        if (green) petal(0, 1.71, 0);
        else {
          for (let i = -1; i <= 1; i++)
            line(
              "#ab5127",
              [
                [-0.41, 1.46, 0.36 * i],
                [0, 1.7 - 0.08 * i * i, 0.34 * i],
                [0.4, 1.49, 0.36 * i],
              ],
              0.05,
            );
          petal(0.33, 1.64, -0.25);
        }
      }
      break;
    }
    case 5:
    case 11: {
      const purple = type === 5;
      const c = purple ? "#8640bf" : "#d62c32",
        hi = purple ? "#ffe3fc" : "#ffe1b8";
      for (let j = 0; j < (purple ? 1 : 2); j++) {
        const x = purple ? 0 : j * 0.76 - 0.38,
          y = purple ? 0.89 : 0.63,
          r = purple ? 0.76 : 0.43;
        s.add(
          b,
          new T.CylinderGeometry(r, r, 1.94, n),
          c,
          [x, y, 0],
          [PI / 2, 0, 0],
        );
        for (const sign of [-1, 1])
          line(
            hi,
            Array.from({ length: compact ? 32 : 60 }, (_, i) => {
              const t = i / (compact ? 31 : 59),
                a = 15 * t;
              return [x + r * t * sin(a), y + r * t * cos(a), sign * 0.976];
            }),
            r * 0.104,
          );
        for (let i = 0; i < 6; i++) {
          const a = i * 0.52 - 0.9;
          line(
            i % 2 ? hi : purple ? "#ba77ec" : "#ff7e65",
            Array.from({ length: 8 }, (_, k) => [
              x + r * sin(a + 0.1 * sin(k * 2)),
              y + r * cos(a + 0.1 * sin(k * 2)),
              0.97 - k * 0.277,
            ]),
            i % 2 ? 0.024 : 0.048,
          );
        }
      }
      if (purple) petal(0.17, 1.64, -0.28);
      break;
    }
    case 6:
    case 19: {
      torus("#c56419", [0, 0.5, 0], 0.676, 0.36, 1.09);
      if (type === 6)
        for (let i = 0; i < 10; i++) {
          const a = (tau * i) / 10;
          oval(
            i % 2 ? "#ffb641" : "#f29727",
            [0.7 * sin(a), 0.56, 0.7 * cos(a)],
            [0.32, 0.345, 0.39],
            [0.6, a, 0.5],
          );
          oval(
            cream,
            [0.7 * sin(a), 0.91, 0.7 * cos(a)],
            [0.05, 0.026, 0.09],
            [0, a, 0],
            9,
          );
        }
      else {
        s.add(
          b,
          surface(n, 12, (a, j) => {
            const t = (j - 2) * 0.31,
              r = 0.672 + 0.378 * cos(t);
            return [
              r * sin(a),
              0.55 +
                0.385 * sin(t) -
                0.18 * Math.max(0, cos(a * 9)) ** 4 * Math.max(0, 1 - j / 4),
              r * cos(a),
              mix("#f92e73", "#ffbada", 0.5 + 0.36 * sin(a * 5 + t)),
            ];
          }),
        );
        for (let i = 0; i < 37; i++) {
          const a = i * 2.4,
            r = 0.67 + 0.18 * cos(i * 17);
          oval(
            ["#fff6bb", "#38d8c7", "#9a2f45", "#ffca24"][i % 4],
            [r * sin(a), 0.95 - (r - 0.67) ** 2, r * cos(a)],
            [0.033, 0.03, 0.093],
            [0, i * 2, 0.27],
            7,
          );
        }
      }
      break;
    }
    case 7: {
      for (const [d, c, y, h] of [
        [1, "#278544", 0.12, 0.69],
        [0.921, "#c3ea78", 0.17, 0.72],
        [0.828, "#ff3943", 0.26, 0.71],
      ] as const) {
        slice(
          [
            [-0.95 * d, -0.48 * d],
            [0, d],
            [0.95 * d, -0.48 * d],
            [0.62 * d, -0.72 * d],
            [0, -0.81 * d],
            [-0.62 * d, -0.72 * d],
          ],
          c,
          y,
          h,
        );
      }
      for (let i = -2; i <= 2; i++)
        oval(
          "#361c28",
          [0.235 * i, 1.03, 0.26 + 0.12 * cos(i)],
          [0.055, 0.034, 0.098],
          [0, -0.36 * i, 0],
          10,
        );
      for (let i = -1; i <= 1; i++)
        oval("#361c28", [i * 0.19, 1.03, -0.1], [0.045, 0.03, 0.08]);
      break;
    }
    case 8: {
      const holes = [
        [0, 0, 0.125],
        ...circle(0.57, 7).map(([x, z]) => [x, z, 0.187]),
      ];
      slice(circle(0.97), "#ffddac", 0.15, 0.54, holes);
      torus("#e3964e", [0, 0.44, 0], 0.986, 0.049, 5.8);
      for (const [x, z, r] of holes)
        torus("#df985b", [x, 0.74, -z], r + 0.008, 0.022, 1);
      break;
    }
    case 12:
    case 15: {
      s.add(
        b,
        new T.CylinderGeometry(0.066, 0.066, 2.92, 8),
        "#df9d54",
        [0, 0.55, -0.17],
        [PI / 2, 0, 0],
      );
      for (let i = 0; i < 4; i++) {
        const z = i * 0.58 - 0.91;
        if (type === 15) {
          for (let j = 0; j < 5; j++) {
            const a = (j * tau) / 5;
            oval(
              j % 2 ? "#398520" : "#7ab626",
              [0.35 * sin(a), 0.6 + 0.35 * cos(a), z],
              [0.244, 0.25, 0.355],
              [0.21, a, 0.12],
            );
          }
        } else
          box(
            i % 2 ? "#ab3916" : "#da6021",
            [0, 0.64, z],
            [1, 0.88, 0.68],
            0.22,
            [0.07, i * 0.13, i * 0.51],
          );
        line(
          char,
          [
            [-0.4, 0.94, z],
            [0, 1.14, z + 0.08],
            [0.41, 0.94, z],
          ],
          0.033,
        );
        for (let j = -1; j <= 1; j++)
          oval(
            "#ffcb61",
            [0.17 * j, 1.095, z - 0.13],
            [0.033, 0.028, 0.06],
            [0.3, i + j, 0],
            7,
          );
      }
      break;
    }
    case 13: {
      oval("#ffa900", [0, 0.74, 0], [0.605, 0.6, 1.31], undefined, 24);
      for (let j = 0; j < 10; j++)
        for (let i = 0; i < 12; i++) {
          const a = ((i + 0.18 * sin(j)) * tau) / 12,
            r = 0.525 - 0.12 * (j / 4.5 - 1) ** 4;
          oval(
            (i * 7 + j * 31) % 17 === 0
              ? "#c24606"
              : (i + j) % 3
                ? "#ffbe08"
                : "#ffe736",
            [sin(a) * r, 0.74 + cos(a) * r, (j - 4.5) * 0.24],
            [0.169, 0.139, 0.157],
            [0, 0, -a],
            compact ? 7 : 11,
          );
        }
      break;
    }
    case 14: {
      for (const side of [-1, 1]) {
        oval(
          side === 1 ? "#d85a0a" : "#e47619",
          [side * 0.32, 0.65, 0],
          [0.467, 0.497, 1.139],
          [0.035, side * 0.12, 0.12],
          26,
        );
        for (let i = -2; i <= 2; i++)
          line(
            char,
            [
              [side * 0.13, 0.99, i * 0.33],
              [side * 0.35, 1.16 - 0.026 * i * i, i * 0.33 + 0.09],
              [side * 0.68, 0.89, i * 0.32 + 0.19],
            ],
            0.044,
          );
        oval("#ffe1ab", [0.145 * side, 0.61, -1.11], [0.16, 0.16, 0.24]);
      }
      petal(0.03, 1.14, -0.36);
      break;
    }
    case 17: {
      slice(
        [
          [-0.96, -0.52],
          [-0.79, -0.85],
          [0.78, -0.85],
          [0.96, -0.52],
          [0.22, 0.91],
          [-0.21, 0.91],
        ],
        "#fff6e4",
        0.14,
        1.09,
      );
      for (let i = 0; i < 60; i++) {
        const z = cos(i * 2.4) * 0.73;
        oval(
          i % 2 ? "#ffe8be" : "#fffdf4",
          [sin(i * 71) * (0.49 + 0.41 * z), 1.285, z],
          [0.065, 0.054, 0.1],
          [0, i, 0],
          8,
        );
      }
      box("#152c29", [0, 0.695, 0.606], [0.77, 1.36, 0.68], 0.092);
      for (let i = -2; i <= 2; i++)
        line(
          "#35533c",
          [
            [i * 0.14, 1.38, 0.32],
            [i * 0.14 + 0.04, 1.38, 0.82],
            [i * 0.14, 0.74, 0.95],
          ],
          0.014,
        );
      break;
    }
    case 18: {
      box("#fff3d9", [0, 0.52, 0], [1.54, 0.79, 2.34], 0.34);
      for (let i = 0; i < 10; i++) {
        const z = i * 0.251 - 1.13;
        oval(
          i % 2 ? "#883513" : "#af4511",
          [0, 1.03 - z * z * 0.11, z],
          [0.872, 0.295, 0.218],
          [0.09, 0.07, 0],
        );
        line(
          "#ffaf48",
          [
            [-0.7, 1.15 - z * z * 0.11, z],
            [0, 1.31 - z * z * 0.11, z + 0.05],
            [0.7, 1.15 - z * z * 0.11, z],
          ],
          0.027,
        );
      }
      box("#172924", [0, 0.746, 0], [1.795, 1.264, 0.443], 0.204);
      petal(0.23, 1.28, -0.67);
      break;
    }
    case 20: {
      s.add(
        b,
        surface(n, 12, (a, j) => {
          const t = (j / 12 - 0.5) * PI,
            r = (1 + 0.074 * sin(a * 5) + 0.04 * sin(a * 9)) * cos(t);
          return [
            r * sin(a),
            0.36 + 0.23 * sin(t),
            r * cos(a),
            mix("#fffbee", "#c56e27", Math.max(0, 1 - abs(t) * 2.3)),
          ];
        }),
      );
      s.oval(
        b,
        "#ff9f00",
        [0.08, 0.57, 0.06],
        [0.56, 0.403, 0.56],
        undefined,
        "wet",
        28,
      );
      oval(
        "#ffe685",
        [0.28, 0.923, 0.19],
        [0.149, 0.033, 0.079],
        [0.27, 0, -0.31],
      );
      for (let i = 0; i < 13; i++)
        oval(
          i % 2 ? char : "#44942f",
          [0.75 * sin(i * 4), 0.54, 0.75 * cos(i * 4)],
          [0.04, 0.021, 0.057],
          [0, i, 0],
          7,
        );
      break;
    }
  }
  return s.bake().body;
}

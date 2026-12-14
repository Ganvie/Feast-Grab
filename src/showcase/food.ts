import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Sculpt, mix, power, surface, tau, type XYZ } from "./sculpt";

const { sin, cos, abs, PI } = Math;
function seeded() {
  let seed = 318;
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

function bun(s: Sculpt) {
  const { style: k, body: b } = s,
    fine = k === 2,
    rand = seeded();
  const count = [8, 10, 13, 6, 11][k],
    twist = [0.38, 0.64, 0.4, 0.76, 0.54][k];
  const profile = [
    [0.001, 0.16, 0],
    [0.58, 0.16, 0],
    [0.82, 0.21, 0],
    [0.95, 0.32, 0.09],
    [1, 0.48, 0.22],
    [1, 0.65, 0.37],
    [0.95, 0.83, 0.54],
    [0.895, 0.99, 0.73],
    [0.8, 1.14, 0.87],
    [0.69, 1.26, 1],
    [0.56, 1.34, 1],
    [0.47, 1.31, 0.89],
    [0.41, 1.13, 0.52],
    [0.35, 0.94, 0],
    [0.001, 0.91, 0],
  ];
  const crust = surface(
    count * (s.compact ? 5 : 12),
    profile.length - 1,
    (a, j) => {
      const [r, y, fold] = profile[j];
      const phase =
        count * (a + fold * twist * 0.65) + (fine ? 0.55 * sin(5 * a) : 0);
      const pinch = ((1 + cos(phase)) * 0.5) ** 3.5;
      const puff = fold * (0.045 - 0.206 * pinch);
      const radius =
        (r + puff + (fine ? 0.024 * sin(7 * a + j * 0.4) : 0) * fold) *
        (k === 0
          ? 1 + 0.07 * sin(y * 2.4)
          : k === 1 && j > 2 && j < 9
            ? 1.045
            : 1);
      const tip =
        j >= 8
          ? 0.025 * sin(a * 3) +
            0.035 * sin(a * 5) +
            (k === 3 ? 0.09 : 0.03) * sin(phase)
          : 0;
      return [
        radius * sin(a),
        y + puff * 0.62 + tip + (k === 0 ? 0.069 * sin(y * 2.4) : 0),
        radius * cos(a),
        mix(
          k === 3 ? "#fff0c7" : fine ? "#ffebc3" : "#ffe8c7",
          "#bc6b32",
          fold * pinch * 0.67 + (j < 4 ? 0.13 : 0),
        ),
      ];
    },
  );
  s.add(b, crust);
  s.oval(b, "#9f331b", [0, 1.18, 0], [0.48, 0.209, 0.47], undefined, "wet");
  for (let i = 0; i < (s.compact ? 12 : fine ? 23 : 13); i++) {
    const a = i * 2.4,
      r = 0.4 * Math.sqrt(rand()),
      d = 0.13 + rand() * 0.11;
    const center: XYZ = [
      r * sin(a),
      1.315 + 0.14 * (0.44 - r) + rand() * 0.1,
      r * cos(a),
    ];
    const rotation: XYZ = [rand() - 0.5, a, rand() - 0.5];
    s.add(
      b,
      new RoundedBoxGeometry(d * 1.2, d, d, s.compact ? 1 : 2, d * 0.27),
      ["#c94320", "#ef652c", "#a42a18", "#df4621"][i % 4],
      center,
      rotation,
      "wet",
    );
    // Anchor the garnish to this cube's rotated top face.
    const top = new T.Vector3(0, d / 2, 0)
      .applyEuler(new T.Euler(...rotation))
      .add(new T.Vector3(...center));
    if (i % 3 === 0) {
      s.add(
        b,
        new T.TorusGeometry(
          0.054,
          0.019,
          s.compact ? 4 : 6,
          s.compact ? 7 : 12,
        ),
        i % 2 ? "#7aa72e" : "#92c332",
        top.toArray(),
        [1.3, a, 0.3],
      );
    } else if (fine) {
      s.oval(
        b,
        "#ffe197",
        top.toArray(),
        [0.014, 0.011, 0.032],
        rotation,
        "base",
        7,
      );
    }
  }
}

function tart(s: Sculpt) {
  const { style: k, body: b } = s,
    fine = k === 2;
  const waves = [12, 16, 23, 10, 14][k],
    layers = s.compact ? 3 : [2, 3, 8, 2, 4][k];
  const flute = (a: number) =>
    cos(waves * a) * [0.05, 0.064, 0.036, 0.095, 0.05][k] +
    (fine ? 0.02 * sin(7 * a) : 0);
  const profile = [
    [0.001, 0.14],
    [0.63, 0.14],
    [0.73, 0.19],
    [0.76, 0.24],
    [0.97, 0.69],
    [1, 0.81],
    [0.99, 0.875],
    [0.95, 0.91],
    [0.89, 0.89],
    [0.86, 0.81],
    [0.76, 0.42],
    [0.001, 0.39],
  ];
  s.add(
    b,
    surface(waves * (s.compact ? 3 : 8), profile.length - 1, (a, j) => {
      const [r, y] = profile[j],
        w = r * (1 + flute(a));
      const hot =
        0.18 * sin(5 * a) + 0.09 * cos(9 * a) + 0.2 * cos(waves * a) + 0.24;
      return [
        w * sin(a),
        y + (fine ? 0.023 * sin(8 * a) * y : 0),
        w * cos(a),
        mix("#ffc450", "#a63d09", hot + (j === 6 ? 0.26 : 0)),
      ];
    }),
  );
  // Overlapping rolled pastry laminations with offset, toasted edges.
  for (let i = 0; i < layers; i++) {
    const t = (i + 0.5) / layers;
    s.add(
      b,
      surface(waves * (s.compact ? 2 : 7), 4, (a, j) => {
        const r =
          (0.765 +
            0.223 * t +
            [0, 0.038, 0.052, 0.036, -0.006][j] / (fine ? 1.5 : 1)) *
          (1 + flute(a));
        const y =
          0.24 +
          0.53 * t +
          ((j - 2) * 0.12) / layers +
          (fine ? 0.018 * sin(6 * a + t * 3) : 0);
        return [
          r * sin(a),
          y,
          r * cos(a),
          mix(
            j < 2 ? "#bb510e" : "#ffcd66",
            "#9f3509",
            0.17 + 0.15 * sin(5 * a + t) + 0.13 * cos(a * waves),
          ),
        ];
      }),
    );
  }
  const level = (x: number, z: number) =>
    0.768 +
    0.089 * (x * x + z * z) +
    (fine ? 0.012 * sin(x * 16) * cos(z * 18) : 0);
  s.add(
    b,
    surface(s.compact ? 28 : 96, s.compact ? 6 : 16, (a, j) => {
      const r = 0.913 * (1 - j / (s.compact ? 6 : 16)) + 0.0001,
        x = sin(a) * r,
        z = cos(a) * r;
      return [
        x,
        level(x, z),
        z,
        mix("#ffcc26", "#f78606", r ** 3 + 0.05 * sin(9 * x)),
      ];
    }),
    undefined,
    undefined,
    undefined,
    "wet",
  );
  const rand = seeded();
  for (let i = 0; i < (s.compact ? 12 : fine ? 31 : 13); i++) {
    const a = i * 2.4,
      r = 0.2 + rand() * 0.5,
      d = (0.055 + rand() * 0.11) * (i > 12 ? 0.42 : 1);
    s.add(
      b,
      surface(s.compact ? 8 : 24, 4, (u, j) => {
        const radius =
          d * (1 - j * 0.246) * (1 + 0.17 * sin(3 * u + i) + 0.12 * cos(5 * u));
        const x = r * sin(a) + radius * sin(u),
          z = r * cos(a) + radius * cos(u) * 0.78;
        return [
          x,
          level(x, z) + 0.007 + 0.018 * sin(j * 0.42),
          z,
          mix("#f99210", i % 3 ? "#a23107" : "#e26005", j * 0.53),
        ];
      }),
      undefined,
      undefined,
      undefined,
      "wet",
    );
  }
}

function sushi(s: Sculpt) {
  const { style: k, body: b } = s,
    fine = k === 2,
    rand = seeded();
  s.add(
    b,
    new RoundedBoxGeometry(
      1.54,
      0.77,
      2.38,
      s.compact ? 1 : 5,
      k === 1 ? 0.22 : 0.38,
    ),
    "#fff2d9",
    [0, 0.55, 0],
  );
  const rows = s.compact ? 2 : fine ? 5 : 3;
  for (let j = 0; j < rows; j++) {
    const n = s.compact ? 20 : fine ? 51 : 29;
    for (let i = 0; i < n; i++) {
      const a = (tau * (i + 0.44 * (j % 2))) / n;
      const y = 0.295 + (j * 0.48) / (rows - 1) + rand() * 0.055;
      const x =
          power(sin(a), 0.55) * (0.744 - 0.045 * abs(j / (rows - 1) - 0.5)),
        z = power(cos(a), 0.55) * 1.14;
      s.oval(
        b,
        i % 3 ? "#fff7df" : "#f8e3bf",
        [x, y, z],
        [0.095, fine ? 0.068 : 0.104, fine ? 0.115 : 0.16],
        [
          rand() - 0.5,
          Math.atan2(
            -Math.sign(z) * abs(z / 1.14) ** 3,
            Math.sign(x) * abs(x / 0.744) ** 3,
          ),
          rand() - 0.5,
        ],
        "base",
        fine ? 8 : 10,
      );
    }
  }
  // A curved salmon loin. Fat bands follow the same section over both edges.
  const fillet = (u: number, v: number): XYZ => {
    const x = 0.89 * sin(u) * (1 - 0.11 * v * v);
    const z = 1.34 * v;
    return [
      x,
      0.91 +
        0.28 * cos(u) -
        0.22 * v ** 6 +
        (fine ? 0.01 * sin(14 * v + u) : 0),
      z,
    ];
  };
  const bands = [5, 6, 8, 4, 7][k];
  const step = s.compact ? 6 : fine ? 18 : 12;
  s.add(
    b,
    surface(s.compact ? 16 : 64, step * bands, (a, j) => {
      const u = a - PI; // ring runs from left to right across the top
      const t = j / (step * bands),
        fall = sin(PI * t) ** 0.19;
      const v =
        1 -
        2 * t +
        ((k === 1 ? 0.125 : 0.2) * (1 - cos(u)) +
          0.043 * sin(3 * u + t * 7) +
          (fine ? 0.029 * cos(6 * u + t * 11) : 0)) *
          sin(t * PI);
      const [x, y, z] = fillet(u, v);
      const stripe = abs((j % step) - step / 2);
      const fat =
        stripe < 1
          ? 1
          : stripe < 2
            ? fine
              ? 0.54
              : 0.15
            : fine && stripe === 4
              ? 0.32
              : 0;
      const end = Math.max(0.0001, fall);
      return [
        x * end,
        (y - 0.79) * end + 0.79 + 0.013 * fat * cos(u),
        z,
        mix(
          fine ? "#f55d29" : "#ff603b",
          "#ffeed1",
          fat * 0.98 + (fine ? 0.12 * (1 + sin(9 * u + 51 * t)) : 0),
        ),
      ];
    }),
    undefined,
    undefined,
    undefined,
    "wet",
  );
  // Small fan of shiso and fish roe on the tail.
  for (let i = -1; i <= 1; i++)
    s.oval(
      b,
      i === 0 ? "#378151" : "#78b337",
      [i * 0.2, 1.205, -0.79],
      [0.129, 0.044, 0.32],
      [0.23, -i * 0.75, 0],
    );
  for (let i = 0; i < 8; i++)
    s.oval(
      b,
      i % 2 ? "#ff8712" : "#f54409",
      [
        0.23 * sin(i * 2.4),
        1.28 + (i > 5 ? 0.105 : 0),
        -0.67 + 0.15 * cos(i * 2.4),
      ],
      [0.102, 0.096, 0.105],
      undefined,
      "wet",
      12,
    );
}

function roast(s: Sculpt) {
  const { style: k, body: b } = s,
    fine = k === 2,
    rand = seeded();
  const rings = s.compact ? 16 : fine ? 48 : 28;
  const skin = surface(s.compact ? 36 : fine ? 96 : 56, rings, (a, j) => {
    const t = PI * (j / rings - 0.5),
      y = 0.88 + 0.738 * sin(t);
    const z = 1.22 * cos(t) * cos(a);
    const split = 0.064 * Math.exp(-((sin(a) * 8) ** 2));
    const crisp = fine
      ? 0.006 *
        (sin(51 * a + 5 * t) * sin(39 * t + sin(9 * a)) +
          cos(31 * t + 23 * a + cos(14 * t)))
      : 0;
    const x = (0.94 + 0.082 * z) * sin(a) * cos(t);
    const toast =
      0.54 +
      0.26 * sin(t * 4) +
      0.22 * cos(5 * a) +
      0.07 * sin(11 * a + 7 * t) +
      crisp * 6;
    return [
      x * (1 + crisp),
      y + crisp - split * Math.max(0, sin(t)),
      z,
      mix(
        k === 3 ? "#ff9322" : "#f58721",
        k === 2 ? "#5f1003" : "#9c240d",
        toast,
      ),
    ];
  });
  s.add(b, skin, undefined, undefined, undefined, "wet");
  for (const side of [-1, 1]) {
    const base = new T.Vector3(0.62 * side, 0.89, -0.6);
    const end = new T.Vector3(0.93 * side, 1.65, -1.17);
    const axis = end.clone().sub(base).normalize();
    const leg = surface(s.compact ? 12 : 32, 16, (a, j) => {
      const t = j / 16,
        radius = 0.51 * Math.sin(PI * t) ** 0.56 * (1.18 - t);
      return [
        radius * sin(a),
        t * 1.15 - 0.19,
        radius * cos(a),
        mix("#ef7619", "#842007", t + 0.09 * cos(a * 3)),
      ];
    });
    leg.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis),
    );
    s.add(b, leg, undefined, base.toArray(), undefined, "wet");
    const tip = end.clone().addScaledVector(axis, -0.13);
    s.stroke(
      b,
      "#ffddab",
      [tip.toArray(), end.clone().addScaledVector(axis, 0.15).toArray()],
      0.091,
    );
    for (const sign of [-1, 1])
      s.oval(
        b,
        "#ffefcb",
        end
          .clone()
          .addScaledVector(axis, 0.15)
          .add(new T.Vector3(0.068 * sign, 0, 0))
          .toArray(),
        [0.107, 0.116, 0.107],
      );
    for (let i = 0; i < 3; i++) {
      const pts: XYZ[] = [];
      for (let j = 0; j < 7; j++) {
        const x = 0.12 + j * 0.082,
          z = (i - 1) * 0.35 + 0.42 * x;
        pts.push([
          side * x,
          0.88 +
            0.738 *
              Math.sqrt(1 - (x / (0.94 + 0.082 * z)) ** 2 - (z / 1.22) ** 2),
          z,
        ]);
      }
      s.stroke(b, "#aa340d", pts, 0.023, "wet");
    }
  }
  if (fine)
    for (let i = 0; i < (s.compact ? 32 : 125); i++) {
      const a = rand() * tau,
        t = rand() * 1.45,
        z = 1.22 * cos(t) * cos(a),
        x = (0.94 + 0.082 * z) * sin(a) * cos(t);
      s.oval(
        b,
        i % 4 ? "#a63608" : "#ffb43c",
        [x, 0.88 + 0.738 * sin(t), z],
        [0.021, 0.014, 0.025],
        undefined,
        "wet",
        6,
      );
    }
}

export const dishes3D = [bun, tart, sushi, roast];

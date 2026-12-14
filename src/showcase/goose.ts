import * as T from "three";
import { Sculpt, pivot, surface, tau, power, mix, type XYZ } from "./sculpt";
import { sleekWing, sleekNeck, plumage } from "./sleek";
import { dishes3D } from "./food";

const { sin, cos, PI } = Math;
const ivory = ["#fff9ef", "#fffefa", "#fff9ed", "#fffdf1", "#fcfffe"];
const orange = ["#ff9c26", "#ff7a13", "#ff9015", "#ff8100", "#ff710b"];

function crown(s: Sculpt, head: T.Group, r: number, h: number) {
  const gold = "#ffba19",
    n = s.style === 3 ? 5 : 6;
  const seat = h * 0.84;
  const ring = surface(n * (s.compact ? 6 : 16), 6, (a, j) => {
    const tip = (0.5 + 0.5 * cos(n * a)) ** 1.8;
    const height = [
      0,
      0.03,
      0.16,
      0.39 + 0.39 * tip,
      0.37 + 0.37 * tip,
      0.06,
      0,
    ][j];
    const width = [0.48, 0.54, 0.54, 0.65, 0.54, 0.43, 0.48][j];
    return [
      r * width * sin(a),
      seat + r * height,
      r * width * cos(a),
      mix(gold, "#fff294", height),
    ];
  });
  s.add(head, ring, undefined, undefined, undefined, "gold");
  s.add(
    head,
    new T.TorusGeometry(
      0.53 * r,
      0.064 * r,
      s.compact ? 4 : 8,
      s.compact ? 16 : 40,
    ),
    gold,
    [0, seat + 0.084 * r, 0],
    [PI / 2, 0, 0],
    "gold",
  );
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n;
    s.oval(
      head,
      gold,
      [0.62 * r * sin(a), seat + 0.77 * r, 0.62 * r * cos(a)],
      [r * 0.081, r * 0.081, r * 0.081],
      undefined,
      "gold",
      10,
    );
    s.add(
      head,
      new T.OctahedronGeometry(r * 0.133),
      i % 2 ? "#16e3c7" : "#f20a44",
      [0.59 * r * sin(a), seat + 0.32 * r, 0.59 * r * cos(a)],
      [0, a, 0],
      "wet",
    );
  }
}

export function face(s: Sculpt, king: boolean, head: T.Group, r: number) {
  const k = s.style,
    white = ivory[k],
    bill = orange[k],
    h = r * [0.94, 0.89, 0.99, 1.14, 0.96][k],
    p = [0.97, 0.76, 1, 0.93, 0.97][k];
  s.add(
    head,
    surface(s.compact ? 14 : 40, s.compact ? 10 : 26, (a, j) => {
      const t = (j / (s.compact ? 10 : 26) - 0.5) * PI,
        width =
          r * power(cos(t), p) * (1 - [0.02, 0.05, 0, 0.19, 0.06][k] * sin(t));
      return [
        width * power(sin(a), p),
        h * power(sin(t), p),
        width * power(cos(a), p),
        mix(white, "#c78469", 0.27 * Math.max(0, -sin(t)) ** 2),
      ];
    }),
  );
  const ink = "#251320";
  for (const side of [-1, 1]) {
    const angle = side * [0.68, 0.64, 0.75, 0.54, 0.72][k];
    const onFace = (a: number, y: number, z = 1): XYZ => [
      r * power(sin(a), p) * z,
      h * y,
      r * power(cos(a), p) * z,
    ];
    const eyeY = [0.07, 0.095, 0.1, 0.155, 0.08][k];
    const eye = [0.127, 0.154, 0.141, 0.172, 0.107][k] * r;
    const rot: XYZ = [-0.075, angle, 0];
    if (k === 3) {
      s.oval(
        head,
        "#fffbdd",
        onFace(angle, eyeY),
        [eye * 1.42, eye * 1.8, eye * 0.59],
        rot,
        "base",
        20,
      );
      s.stroke(
        head,
        ink,
        [
          onFace(angle * 1.35, 0.47, 0.89),
          onFace(angle, 0.53, 0.88),
          onFace(angle * 0.62, 0.5, 0.9),
        ],
        0.022,
      );
    }
    const iris = onFace(angle, eyeY, k === 3 ? 1.067 : 1);
    s.oval(
      head,
      ink,
      iris,
      [eye, eye * (k === 3 ? 1.32 : 1.12), eye * 0.56],
      rot,
      "ink",
      18,
    );
    s.oval(
      head,
      "#ffffff",
      [
        iris[0] + eye * (0.5 * sin(angle) - 0.22 * cos(angle)),
        iris[1] + eye * 0.36,
        iris[2] + eye * (0.5 * cos(angle) + 0.22 * sin(angle)),
      ],
      [eye * 0.26, eye * 0.26, eye * 0.22],
      rot,
      "light",
      10,
    );
    if (k !== 2 && k !== 4)
      s.oval(
        head,
        k === 1 ? "#ff7d70" : "#ffa28c",
        onFace(angle * 1.38, -0.19, 0.997),
        [r * 0.167, h * 0.081, r * 0.046],
        [0.16, angle * 1.38, 0],
        "base",
        14,
      );
  }
  const mouthY = -0.2 * h;
  const jaw = pivot("jaw", head, [0, mouthY, 0.85 * r]);
  const width = r * [0.415, 0.39, 0.33, 0.51, 0.36][k],
    length = r * [0.41, 0.415, 0.51, 0.55, 0.56][k];
  s.oval(
    head,
    bill,
    [0, mouthY + 0.092 * r, r + length * 0.39],
    [width, r * 0.157, length],
    [-0.08, 0, 0],
    "base",
    24,
  );
  s.oval(
    head,
    bill,
    [0, mouthY + 0.18 * r, 0.994 * r],
    [width * 0.54, r * 0.13, r * 0.15],
  );
  for (const side of [-1, 1])
    s.oval(
      head,
      "#a3410b",
      [side * width * 0.39, mouthY + 0.236 * r, r + length * 0.53],
      [r * 0.029, r * 0.018, r * 0.05],
      undefined,
      "base",
      8,
    );
  s.oval(
    jaw,
    "#6a251b",
    [0, 0, r * 0.15 + length * 0.41],
    [width * 0.923, r * 0.055, length * 0.925],
  );
  s.oval(
    jaw,
    "#fc7465",
    [0, 0.032 * r, r * 0.15 + length * 0.66],
    [width * 0.64, r * 0.06, length * 0.57],
  );
  s.oval(
    jaw,
    k === 3 ? "#f15105" : "#ed680f",
    [0, -r * 0.088, r * 0.15 + length * 0.42],
    [width * 0.92, r * 0.117, length * 0.93],
    [0.055, 0, 0],
    "base",
    20,
  );
  if (king) crown(s, head, r, h);
  else if (k !== 1) {
    const tufts = [2, 0, 1, 3, 0][k];
    for (let i = 0; i < tufts; i++) {
      const t = i - (tufts - 1) * 0.5;
      s.oval(
        head,
        white,
        [r * t * 0.19, h * (0.95 - 0.05 * t), -0.18 * r],
        [r * 0.135, h * (0.26 - t * 0.04), 0.15 * r],
        [-0.76, 0, -0.34 * t],
        "base",
        14,
      );
    }
  } else {
    // A little lacquered star pin above the temple.
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      s.oval(
        head,
        "#ffbc18",
        [r * (0.78 + 0.105 * sin(a)), h * (0.63 + 0.123 * cos(a)), 0.435 * r],
        [r * 0.08, r * 0.142, r * 0.075],
        [0, 0.55, -a],
        "gold",
        12,
      );
    }
  }
  return jaw;
}

function limbs(s: Sculpt, food: number, side: number) {
  const { style: k, body: b } = s,
    white = ivory[k];
  const x = [0.905, 0.93, 0.804, 0.845][food],
    y = [0.86, 0.695, 0.825, 0.93][food];
  const wing = pivot(side < 0 ? "wingL" : "wingR", b, [
    side * (x + (k === 4 && food === 1 ? 0.059 : 0)),
    y,
    k === 4 ? 0.36 : 0.28,
  ]);
  if (k === 4) sleekWing(s, wing, side);
  else {
    const base = [0.29, 0.215, 0.176, 0.206][k],
      length = [0.625, 0.51, 0.38, 0.59][k];
    s.oval(
      wing,
      white,
      [side * 0.078, -0.13, -0.26],
      [base, base * 1.19, length],
      [-0.46, 0, side * 0.1],
      "base",
      24,
    );
    if (k === 0)
      for (let j = 0; j < 2; j++) {
        s.oval(
          wing,
          "#fff2da",
          [side * 0.298, -0.19 + j * 0.136, -0.46 - j * 0.094],
          [0.092, 0.131, 0.26],
          [-0.3, 0, 0],
        );
      }
    const feathers = [0, 2, 2, 4][k];
    for (let j = 0; j < feathers; j++) {
      const lift = k === 3 ? 0.175 : 0.03;
      const t = j / (feathers - 1);
      s.oval(
        wing,
        j % 2 ? "#fff0d3" : white,
        [
          side * (base * 0.6 + t * 0.047),
          -0.275 + t * 0.2 + lift * t,
          -length * (0.69 + t * 0.38),
        ],
        [
          base * 0.62,
          base * (k === 3 ? 0.68 : 0.56),
          length * (k === 3 ? 0.83 : 0.55),
        ],
        [-0.34 + t * (k === 3 ? 1.08 : 0.52), -0.105 * side, 0],
        "base",
        16,
      );
    }
  }
  const foot = pivot(side < 0 ? "footL" : "footR", b, [
    side * 0.39,
    0.195,
    food === 2 ? 0.72 : 0.44,
  ]);
  const size = [1, 0.91, 0.77, 1.08, 0.88][k];
  foot.scale.setScalar(size);
  foot.position.y = 0.19 * size;
  foot.rotation.y = 0.22 * side;
  const color = orange[k];
  s.oval(foot, color, [0, 0.077, -0.012], [0.12, 0.228, 0.142], [-0.39, 0, 0]);
  s.oval(foot, color, [0, -0.084, 0.21], [0.245, 0.105, 0.343]);
  for (const j of [-1, 0, 1])
    s.oval(
      foot,
      color,
      [j * 0.147, -0.093, 0.403 - Math.abs(j) * 0.045],
      [0.122, 0.09, 0.217],
      [0, j * 0.32, 0],
    );
  return { wing, foot };
}

export function build(style: number, food: number) {
  const s = new Sculpt(style),
    { body } = s;
  dishes3D[food](s);
  if (style === 4) plumage(s, food);
  const left = limbs(s, food, -1),
    right = limbs(s, food, 1);
  const r = [0.601, 0.532, 0.365, 0.48, 0.352][style] * (food === 3 ? 0.9 : 1);
  const z = [0.82, 0.85, 1.02, 0.99][food];
  const y = style === 4 ? 0.608 : [0.66, 0.56, 0.685, 0.77][food];
  const height =
    [0.91, 0.79, 0.8, 1.12, 1.375][style] + [0.05, -0.08, 0, 0.06][food];
  const neck = pivot("neck", body, [0, y, z - (style === 4 ? 0.04 : 0.13)]);
  const head = pivot("head", neck, [0, height, style === 4 ? 0.408 : 0.31]);
  if (style === 4) sleekNeck(s, neck, height);
  else {
    const neckWidth = r * [0.62, 0.6, 0.61, 0.51][style];
    s.add(
      neck,
      surface(24, 16, (a, j) => {
        const t = j / 16,
          width = neckWidth * (1 + 0.26 * cos(t * tau)) * Math.min(1, t * 5.5);
        return [
          width * sin(a),
          height * t,
          0.31 * t + 0.117 * sin(t * PI) + width * cos(a),
          ivory[style],
        ];
      }),
    );
  }
  const jaw = face(s, food === 3, head, r);
  // Food-heavy and compact variants have distinct body-to-head ratios.
  const scale = [1, 0.94, 1.095, 1, 0.99][style];
  body.scale.setScalar(scale);
  return { ...s.bake(), style, neck, head, jaw, left, right, scale };
}

export type Model = ReturnType<typeof build>;
export function pose(m: Model, time: number, action: number, elapsed: number) {
  const breath = sin(time * 2.7),
    cheer = action === 4,
    flapping = action === 2 || cheer;
  const pulse = flapping ? Math.sin(PI * Math.min(1, elapsed / 1.4)) : 0;
  const flap = pulse * (0.55 + 0.45 * sin(elapsed * 23)),
    kick = pulse * sin(elapsed * 15);
  const open = cheer
    ? Math.abs(sin(PI * Math.min(2, elapsed / 0.125)))
    : action === 3
      ? sin(PI * Math.min(1, elapsed / 0.24))
      : 0;
  m.body.scale.y = m.scale * (1 + 0.012 * breath);
  m.body.position.y = cheer ? 0.32 * Math.abs(sin(elapsed * 7)) * pulse : 0;
  m.body.rotation.z = cheer ? 0.14 * kick : 0;
  m.neck.rotation.x = 0.022 * breath - open * 0.135;
  m.head.rotation.set(
    -0.075 - open * 0.11,
    (m.style === 4 ? 0.02 : 0.44) + 0.06 * breath,
    (m.style === 3 ? 0.15 : 0.055) + 0.045 * breath + 0.16 * kick,
  );
  m.jaw.rotation.x = 0.82 * open;
  m.left.wing.rotation.set(0.35 * flap, 1.14 * flap, -1.5 * flap);
  m.right.wing.rotation.set(0.35 * flap, -1.14 * flap, 1.5 * flap);
  m.left.foot.rotation.x = kick * 0.89;
  m.right.foot.rotation.x = -kick * 0.89;
  for (const mesh of m.rims) mesh.visible = action === 1;
}

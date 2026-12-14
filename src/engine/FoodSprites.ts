import { drawModel } from "./FoodModels";
import { foods, contours, type FoodStyle } from "../data/foods";
type C = CanvasRenderingContext2D;
const cache = new Map<string, HTMLCanvasElement>();
const urls = new Map<string, string>();
export function texture(size: number) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  return el;
}
function pathOf(type: number) {
  const shape = new Path2D();
  const { points, holes } = contours[type];
  points.forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  for (const [x, y, r] of holes) {
    shape.moveTo(x + r, y);
    shape.arc(x, y, r, 0, Math.PI * 2);
    shape.closePath();
  }
  return shape;
}
function details(c: C, type: number) {
  const cream = "#fff4ca",
    dark = "#632e23",
    red = "#b83e22",
    green = "#52953c";
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    col: string,
    angle = 0,
  ) => {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, 2 * Math.PI);
    c.fillStyle = col;
    c.fill();
  };
  const line = (d: string, col: string, w = 2) => {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke(new Path2D(d));
  };
  const area = (d: string, col: string) => {
    c.fillStyle = col;
    c.fill(new Path2D(d));
  };
  switch (type) {
    case 0:
      oval(0, -6, 6, 4, "#cf8545");
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(0, -6);
        c.rotate((i * Math.PI) / 4);
        line("M0 0Q-9 7 -6 15", "#d69856", 2.6);
        line("M2 2Q-4 8 -4 12", "#fff9df", 3);
        c.restore();
      }
      break;
    case 1:
      oval(-1, 4, 21, 10, "#ff7250");
      for (let i = -20; i <= 20; i += 8)
        line("M" + i + " -16q-8 12 2 24", "#fff5daac", 5);
      line("M-23 9Q-8 17 21 10", "#ffded4", 5);
      break;
    case 2:
      for (let i = -24; i <= 24; i += 8)
        line("M" + i + " 4l2 16", "#cb732b", 3);
      oval(0, -6, 24, 15, "#fff1a0");
      oval(0, -6, 20, 12, "#d88544");
      for (let i = 0; i < 9; i++)
        oval(
          14 * Math.cos(i * 0.7),
          -6 + 8 * Math.sin(i * 0.7),
          4,
          3,
          "#ffca6a",
        );
      oval(0, -6, 7, 6, "#ff531c");
      oval(-3, -8, 2, 2, cream);
      break;
    case 3:
      for (let i = 0; i < 16; i++)
        oval(
          21 * Math.cos((i * Math.PI) / 8),
          21 * Math.sin((i * Math.PI) / 8),
          5,
          5,
          "#bd622c",
        );
      oval(0, -2, 22, 21, "#ffdc81");
      oval(0, -3, 18, 17, "#ef8a18");
      oval(1, -2, 16, 15, "#ffcb13");
      oval(9, -8, 4, 2, "#e68d12", -0.6);
      oval(-6, -11, 6, 2, cream, -0.4);
      break;
    case 4:
      area("M-27 9Q-5 -11 27 2Q2 30 -27 9", "#377c41");
      line("M-22 8L21 3", "#b5dc58");
      for (let i = 0; i < 6; i++)
        oval(i * 5 - 14, -10 + Math.sin(i * 4) * 4, 1.3, 2.4, cream, 0.6);
      break;
    case 5:
      line("M-28 8Q0 29 28 6", "#77408e", 5);
      oval(0, -5, 23, 15, "#733783");
      line(
        "M-18 4C-38 -23 29 -26 19 -3C13 12 -18 8 -10 -5Q-5 -13 6 -5",
        "#ffedd6",
        5,
      );
      break;
    case 6:
      for (let i = 0; i < 11; i++) {
        c.rotate((2 * Math.PI) / 11);
        line("M11 -2Q16 5 26 4", "#b25b2d", 3);
        oval(19, 0, 4, 1.7, "#ffd881", 0.5);
      }
      break;
    case 7:
      line("M-26 14Q0 26 26 14", "#b6ec71", 14);
      line("M-26 17Q0 29 26 17", "#337e43", 9);
      for (const [x, y] of [
        [0, -12],
        [-6, -7],
        [6, -7],
        [-15, 10],
        [15, 10],
      ])
        oval(x, y, 1.7, 3, dark, x * 0.05);
      break;
    case 8:
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        line("M17 -7Q21 -5 22 0", "#c98558", 1.6);
      }
      break;
    case 9:
      oval(0, 3, 26, 23, "#743522");
      oval(0, -4, 25, 23, "#af5430");
      area("M-19 -15L0 -8L15 -19L5 -3L18 11L0 2L-17 12L-6 -3Z", cream);
      break;
    case 10:
      for (let i = 0; i < 15; i++)
        oval(
          18 * Math.sin(i * 5),
          i * 2.6 - 19,
          2,
          1.3,
          i % 3 ? "#d29058" : green,
          i,
        );
      line("M-20 8Q-4 20 18 10", "#ffc06d", 4);
      break;
    case 11:
      for (let i = -22; i < 18; i += 11)
        line("M" + i + " -23q13 15 3 45", cream, 4);
      oval(16, 0, 11, 21, "#b93732");
      line("M15 -17C5 -10 8 18 16 15C24 12 24 -10 16 -7Q12 -4 15 6", cream, 3);
      break;
    case 12:
    case 15:
      line("M-33 0H33", "#ffd275", 6);
      for (let i = -18; i <= 18; i += 12) {
        oval(i, 0, 6.5, 12, type === 12 ? "#a43617" : "#347338");
        oval(i, -2, 6, 9, type === 12 ? "#ff9140" : "#98d637");
        line("M" + (i - 2) + " -4l4 -4", dark, 1.7);
        oval(i + 3, 4, 1, 2, cream);
      }
      break;
    case 13:
      for (let i = -27; i <= 27; i += 7)
        for (let j = -8; j <= 8; j += 8)
          oval(i, j, 3, 3.6, j < 1 ? "#fff16a" : "#ee9214");
      area("M-31 -13L-14 0L-23 0L-12 12L-31 12", green);
      break;
    case 14:
      line("M-17 13Q-4 -2 17 -3", "#a63417", 4);
      for (let i = -13; i < 9; i += 8) line("M" + i + " -10l7 7", "#ffcf74", 3);
      oval(12, 7, 3, 1, cream, -0.6);
      oval(5, 11, 3, 1, cream, 0.5);
      break;
    case 16:
    case 18:
      area("M-28 0Q0 18 28 0V22H-28", cream);
      line("M-25 5Q0 15 26 5", dark);
      for (let i = -24; i < 24; i += 10)
        line(
          "M" + i + " -22q0 12 11 28",
          type === 16 ? "#ffdeac" : "#d5833e",
          4,
        );
      if (type === 18) area("M-8 -23H6L10 22H-6Z", "#223732");
      break;
    case 17:
      area("M-11 2Q0 -1 11 2V25H-11Z", "#263a35");
      line("M-6 6V19M0 5V17", "#446056", 2);
      for (let i = -1; i <= 1; i++)
        oval(i * 5, -11 - 6 * Math.cos(i), 1.4, 2.1, dark, i);
      break;
    case 19:
      for (let i = 0; i < 20; i++) {
        c.rotate(Math.PI / 10);
        oval(
          16 + 4 * Math.sin(7 * i),
          0,
          3.4,
          1.4,
          [cream, "#57eddc", "#ab3746", "#ffee33"][i % 4],
          i,
        );
      }
      break;
    case 20:
      oval(4, 2, 15, 15, "#ef8320");
      oval(3, 0, 14, 13, "#ffc515");
      oval(-2, -5, 5, 3, cream, -0.6);
      break;
    case 21:
      oval(-4, 0, 19, 15, "#eb7125");
      oval(-6, -2, 14, 10, "#b73710", 0.4);
      line("M-15 -8Q-7 -14 3 -7", "#ffb442", 3);
      area("M6 17C7 14 13 14 14 9C16-1 1-2-1 8Q-2 14 1 17V24H6Z", "#8c260d");
      oval(6, 8, 6, 6, "#fa912b");
      oval(6, 6, 3, 1.5, cream, -0.6);
      line("M1 21H6", cream, 4);
      oval(19, -21, 2, 2, dark);
      area("M21 -20L30 -22L27 -16L21 -17", "#ffcd50");
      line("M-13 -9l4 -1M-4 -10l3 1", cream);
      break;
  }
}

// Positions are in food coordinates. Leave room for the holes, toppings and nori.
const faces: [
  x: number,
  y: number,
  scale: number,
  expression: "smile" | "wink" | "happy" | "yum",
][] = [
  [0, 6, 1.18, "smile"],
  [0, 2, 1.07, "wink"],
  [0, 12, 0.89, "happy"],
  [0, 1, 1.05, "yum"],
  [0, -3, 1, "smile"],
  [0, 10, 0.95, "wink"],
  [0, 15, 0.96, "happy"],
  [0, 2, 0.97, "yum"],
  [0, 19, 0.84, "smile"],
  [0, 12, 0.96, "wink"],
  [0, 0, 1.16, "happy"],
  [-8, 1, 0.95, "smile"],
  [0, 0, 0.91, "wink"],
  [5, 0, 0.96, "happy"],
  [-4, 1, 1, "yum"],
  [0, 0, 0.91, "smile"],
  [0, -3, 1.03, "happy"],
  [0, -5, 0.9, "smile"],
  [0, 1, 1.2, "wink"],
  [0, 15, 0.96, "yum"],
  [3, 1, 0.97, "smile"],
  [-9, 0.5, 0.91, "happy"],
];

function face(c: C, type: number) {
  const [x, y, scale, expression] = faces[type];
  const ink = "#381528";
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const dot = (u: number, v: number, rx: number, ry: number, color: string) => {
    c.beginPath();
    c.ellipse(u, v, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  const curve = (d: string, width: number) => {
    const path = new Path2D(d);
    c.strokeStyle = "#fff0cecb";
    c.lineWidth = width + 1.6;
    c.stroke(path);
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke(path);
  };
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    dot(10.5, 3, 3.7, 2.25, "#ff7184");
    dot(11.4, 2.6, 1, 0.65, "#ffd0c3");
    if (expression === "happy" || (expression === "wink" && side === 1)) {
      curve("M4.8 0Q7.4 -4.5 10.2 0", 2.25);
    } else {
      dot(7.5, -0.6, 3.25, 4.35, "#fff0cece");
      dot(7.5, -0.6, 2.65, 3.7, ink);
      dot(7.5 - side * 0.7, -2, 1.12, 1.3, "white");
      dot(7.5 + side, 0.9, 0.5, 0.5, "#ffe3d1");
    }
    c.restore();
  }
  if (expression === "yum" || expression === "happy") {
    const mouth = new Path2D("M-3 1.5Q0 2.5 3 1.5C3 8 -3 8 -3 1.5Z");
    c.fillStyle = ink;
    c.fill(mouth);
    c.strokeStyle = ink;
    c.lineWidth = 1.3;
    c.stroke(mouth);
    dot(
      0,
      expression === "yum" ? 5.5 : 4.5,
      1.85,
      expression === "yum" ? 2.1 : 1.1,
      "#ff8294",
    );
  } else {
    curve("M-2.7 1.7Q0 5.6 2.7 1.7", 1.85);
  }
  c.restore();
}

export function sprite(
  type: number,
  smoke = false,
  style: FoodStyle = "model3d",
) {
  const key = [style, type, smoke].join("/");
  if (cache.has(key)) return cache.get(key)!;
  if (style === "model3d") {
    const model = texture(256);
    const ctx = model.getContext("2d")!;
    if (smoke) {
      ctx.drawImage(sprite(type, false, style), 0, 0);
      ctx.globalCompositeOperation = "source-in";
      const haze = ctx.createLinearGradient(0, 30, 70, 232);
      haze.addColorStop(0, "#614657");
      haze.addColorStop(1, "#1e1124");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, 256, 256);
    } else drawModel(ctx, type);
    cache.set(key, model);
    return model;
  }
  const canvas = texture(216),
    c = canvas.getContext("2d")!;
  c.scale(3, 3);
  c.translate(36, 36);
  c.lineJoin = "round";
  c.lineCap = "round";
  const p = pathOf(type),
    color = foods[type][2];
  c.fillStyle = smoke ? "#36202b" : color;
  c.fill(p, "evenodd");
  c.save();
  c.clip(p, "evenodd");
  if (!smoke) {
    c.save();
    details(c, type);
    c.restore();
  }
  const light = c.createLinearGradient(-9, -24, 10, 24);
  light.addColorStop(0, "#fffdeb65");
  light.addColorStop(0.45, "#ffffff00");
  light.addColorStop(0.8, "#8b290014");
  light.addColorStop(1, "#691d0577");
  c.fillStyle = light;
  c.fillRect(-36, -36, 72, 72);
  if (!smoke) {
    c.save();
    c.translate(2, 4);
    c.strokeStyle = "#fff5be70";
    c.lineWidth = 5;
    c.stroke(p);
    c.restore();
    const top =
      foods[type][1] === "stick"
        ? -7
        : foods[type][1] === "round" || foods[type][1] === "ring"
          ? -18
          : -13;
    c.fillStyle = "#fffce6df";
    c.beginPath();
    c.ellipse(-11, top, 4.2, 1.9, -0.4, 0, Math.PI * 2);
    c.ellipse(-4.6, top - 1.9, 1.35, 1.35, 0, 0, Math.PI * 2);
    c.fill();
    face(c, type);
  }
  c.translate(-1, -3);
  c.strokeStyle = "#4c150a38";
  c.lineWidth = 4;
  c.stroke(p);
  c.restore();
  c.strokeStyle = smoke ? "#180f18" : "#572b1d";
  c.lineWidth = smoke ? 2.5 : 3.1;
  c.stroke(p);
  c.save();
  c.clip(p, "evenodd");
  c.translate(1, 2);
  c.lineWidth = 1.7;
  c.strokeStyle = "#fffbc085";
  c.stroke(p);
  c.restore();
  cache.set(key, canvas);
  return canvas;
}
export function foodURL(type: number, style: FoodStyle = "model3d") {
  const key = style + type;
  if (!urls.has(key)) urls.set(key, sprite(type, false, style).toDataURL());
  return urls.get(key)!;
}

// Cache both contact and diffuse lobes outside the frame loop. Draw the
// source off-canvas so only the blurred, alpha-shaped shadows remain.
export function foodShadow(type: number) {
  const key = "shadow" + type;
  if (cache.has(key)) return cache.get(key)!;
  const canvas = texture(168);
  const c = canvas.getContext("2d")!;
  c.shadowOffsetX = 168;
  for (const [blur, color] of [
    [3, "#37100086"],
    [11, "#28080a77"],
  ] as const) {
    c.shadowColor = color;
    c.shadowBlur = blur;
    c.drawImage(sprite(type), 12 - 168, 12, 144, 144);
  }
  cache.set(key, canvas);
  return canvas;
}

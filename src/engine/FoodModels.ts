import { holes } from "../data/foods";

type Paint = string | CanvasGradient;
type Height = (x: number, y: number) => number;
const tau = Math.PI * 2;
const { cos, sin, sqrt, abs, hypot, atan2, max, min, exp } = Math;
const size = 256;
const scale = size / 72;
const dome =
  (
    cx: number,
    cy: number,
    w: number,
    h: number,
    z: number,
    power = 2,
  ): Height =>
  (x, y) =>
    z *
    sqrt(max(0, 1 - abs((x - cx) / w) ** power - abs((y - cy) / h) ** power));

// Draw albedo first. Sample the relief once per texel, then light its normal.
// This keeps the small textures deterministic and the frame loop entirely 2D.
export function drawModel(target: CanvasRenderingContext2D, type: number) {
  let seed = type + 197;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  const material = layer.getContext("2d", { willReadFrequently: true })!;
  for (const ctx of [target, material]) {
    ctx.setTransform(scale, 0, 0, scale, size / 2, size / 2);
    ctx.lineCap = ctx.lineJoin = "round";
  }
  let c = target;
  const gradient = (g: CanvasGradient, colors: string[]) => {
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  };
  const ramp = (
    x: number,
    y: number,
    u: number,
    v: number,
    ...colors: string[]
  ) => gradient(c.createLinearGradient(x, y, u, v), colors);
  const radial = (x: number, y: number, r: number, ...colors: string[]) =>
    gradient(c.createRadialGradient(x, y, 0, x, y, r), colors);
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: Paint,
    rotation = 0,
  ) => {
    c.beginPath();
    c.ellipse(x, y, w, h, rotation, 0, tau);
    c.fillStyle = color;
    c.fill();
  };
  const fill = (path: string, color: Paint) => {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  };
  const line = (path: string, width: number, color: Paint) => {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(new Path2D(path));
  };
  const local = (x: number, y: number, a: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    draw();
    c.restore();
  };
  const bead = (
    x: number,
    y: number,
    w: number,
    h: number,
    light: string,
    mid: string,
    dark: string,
    a = 0,
  ) => {
    local(x, y, a, () => {
      c.scale(w, h);
      oval(0, 0, 1, 1, radial(-0.32, -0.42, 1.49, light, mid, dark));
      oval(-0.36, -0.43, 0.25, 0.13, "#fffff5ab", -0.42);
    });
  };
  const scatter = (
    count: number,
    cx: number,
    cy: number,
    w: number,
    h: number,
    draw: (x: number, y: number, i: number) => void,
  ) => {
    for (let i = 0; i < count; i++) {
      const a = random() * tau,
        r = sqrt(random());
      draw(cx + cos(a) * r * w, cy + sin(a) * r * h, i);
    }
  };
  const shine = (x: number, y: number, r: number, angle = -0.4) => {
    oval(x, y, r, r * 0.34, "#fffef7c9", angle);
    oval(
      x + cos(angle) * (r + 1.7),
      y + sin(angle) * (r + 1.7),
      r * 0.28,
      r * 0.22,
      "#fffbe7dc",
    );
  };
  const sesame = (x: number, y: number) =>
    bead(x, y, 1.58, 0.72, "#ffffed", "#ffe2a1", "#b15f2c", random() * Math.PI);
  const leaf = (x: number, y: number, a: number, k = 1) => {
    local(x, y, a, () => {
      c.scale(k, k);
      fill(
        "M0 0Q-1 -8 13 -7Q11 3 0 0",
        ramp(2, -8, 5, 1, "#bfea45", "#61b820", "#126730"),
      );
      line("M0 0Q4 -3 10 -5", 0.62, "#edff8f");
      line("M5 -3l1 -2M7 -3.8l2 .4", 0.35, "#edff8f");
    });
  };
  const roast = (x: number, y: number) => {
    oval(
      x,
      y,
      0.5 + random() * 1.5,
      0.35 + random() * 0.85,
      random() < 0.45 ? "#4911019a" : "#b32d00a3",
      random() * 2,
    );
  };
  const rice = (cx: number, cy: number, w: number, h: number, n: number) => {
    scatter(n, cx, cy, w, h, (x, y) => {
      const a = random() * Math.PI;
      oval(x + 0.15, y + 0.35, 1.95, 1.05, "#bf7d484d", a);
      oval(x, y, 1.9, 1, "#fffcf0d0", a);
    });
  };
  const relief = (
    base: Paint,
    height: Height,
    gloss: number,
    grain = 5,
    paint?: () => void,
  ) => {
    c = material;
    c.fillStyle = base;
    c.fillRect(-36, -36, 72, 72);
    paint?.();
    const image = c.getImageData(0, 0, size, size);
    const rgb = image.data;
    const z = new Float32Array(size * size);
    for (let j = 0, i = 0; j < size; j++) {
      const y = (j + 0.5 - size / 2) / scale;
      for (let k = 0; k < size; k++, i++)
        z[i] = height((k + 0.5 - size / 2) / scale, y);
    }
    for (let i = 0; i < z.length; i++) {
      const p = i * 4;
      if (!(z[i] > 0)) {
        rgb[p + 3] = 0;
        continue;
      }
      const dx = (z[i - 1] - z[i + 1]) * scale * 0.5,
        dy = (z[i - size] - z[i + size]) * scale * 0.5;
      const nz = 1 / sqrt(1 + dx * dx + dy * dy),
        nx = dx * nz,
        ny = dy * nz;
      const key = max(0, 0.67 * nz - 0.47 * nx - 0.57 * ny);
      const bounce = max(0, 0.73 * nx + 0.68 * ny);
      const rim = (1 - nz) ** 3;
      const occlusion = 1 - 0.22 * exp(-z[i] * 0.7);
      const diffuse = (0.5 + 0.61 * key + 0.15 * bounce) * occlusion;
      const half = max(0, 0.905 * nz - 0.27 * nx - 0.329 * ny);
      const coat = gloss * (110 * half ** 82 + 40 * half ** 12);
      const light = coat + rim * (34 + 41 * key) + (random() - 0.5) * grain;
      rgb[p] = rgb[p] * (diffuse + 0.06 * (1 - key)) + light + 14 * bounce;
      rgb[p + 1] = rgb[p + 1] * diffuse + light * 0.96 + 8 * bounce;
      rgb[p + 2] = rgb[p + 2] * (diffuse - 0.035) + light * 0.91 + 17 * bounce;
    }
    c.putImageData(image, 0, 0);
    c = target;
    c.drawImage(layer, -36, -36, 72, 72);
  };
  const berry = (x: number, y: number, r: number) =>
    bead(x, y, r, r * 0.94, "#ffad64", "#f33215", "#731326");
  const spiral = (
    x: number,
    y: number,
    w: number,
    h: number,
    width: number,
    color: string,
  ) => {
    c.beginPath();
    for (let i = 0; i <= 180; i++) {
      const t = i / 180,
        a = t * 10.6 - 1;
      c.lineTo(x + w * t * cos(a), y + h * t * sin(a));
    }
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  };

  switch (type) {
    case 0: {
      // Pleats fade into the steamed dough away from the opening.
      oval(0, 9, 25, 17, ramp(0, 6, 0, 26, "#b78456", "#fbefe3", "#c49b7a"));
      for (let i = 0; i < 21; i++) {
        const a = i * 0.157;
        oval(24 * cos(a), 9 + 16 * sin(a), 1.65, 1.25, "#fffbee", a);
      }
      const bun = dome(0, -1, 26, 24, 21);
      relief(
        "#ffefd7",
        (x, y) => {
          const r = hypot(x, y + 9),
            a = atan2(y + 9, x);
          const creases = (0.5 + 0.5 * cos(a * 10 + r * 0.23)) ** 3;
          return max(
            0,
            bun(x, y) *
              (1 -
                0.23 * exp((-r * r) / 140) * creases -
                0.32 * exp((-r * r) / 26)),
          );
        },
        0.1,
        8,
      );
      fill(
        "M-9 -9L-5 -13L0 -12L4 -15L8 -9L4 -5L0 -6L-5 -4Z",
        radial(0, -9, 9, "#53140d", "#b9511a", "#ecd096"),
      );
      scatter(18, 0, -9, 5.9, 3.3, (x, y) =>
        bead(x, y, 1.85, 1.6, "#ffb353", "#dc3911", "#6d1008"),
      );
      break;
    }
    case 1: {
      const skin = dome(0, 1, 28, 18, 15, 2.3);
      relief(
        "#fff4e9",
        (x, y) => {
          const crease = cos((x + 0.017 * (y + 7) ** 2) * 0.94);
          return skin(x, y) * (1 + 0.14 * crease * exp(-((y + 10) ** 2) / 90));
        },
        0.48,
        5,
        () => {
          for (const x of [-13, -2, 10]) {
            oval(
              x,
              4,
              13,
              12,
              radial(x - 2, 4, 13, "#ff7048", "#ff987d", "#ffe3de00"),
            );
            line(`M${x} -4q-6 5 0 12`, 1.7, "#fff2d97c");
          }
        },
      );
      for (let i = -3; i < 4; i++) {
        local(i * 6, -14 + abs(i) * 1.3, i * 0.19, () => {
          fill(
            "M-3 2Q-5 -7 0 -5Q4 -5 2 0Q-1 4 1 10Z",
            ramp(-3, 0, 3, 1, "#c79c8d", "#fffef8", "#f2d4c6"),
          );
        });
      }
      line("M-22 7Q-10 18 15 12", 1.45, "#fffef2b8");
      shine(-14, 1, 4);
      break;
    }
    case 2: {
      const purse = dome(0, 1, 24, 21, 16, 3.6);
      relief(
        "#ffb823",
        (x, y) =>
          purse(x, y) *
          (1 + 0.13 * cos(x * 0.75 + y * 0.11) + 0.025 * sin(x * 1.3)),
        0.25,
        9,
      );
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18;
        bead(
          21 * cos(a),
          -7 + 12 * sin(a),
          4.6,
          3.2,
          "#fff9af",
          "#ffcf33",
          "#ca610c",
          a + 0.6,
        );
      }
      oval(
        0,
        -7,
        19,
        11.5,
        radial(-5, -12, 24, "#fff2bc", "#ecaa58", "#9c440e"),
      );
      rice(0, -7, 16, 9, 85);
      scatter(12, 0, -7, 16, 8, (x, y) =>
        oval(x, y, 1.5, 1, "#639331", random() * 3),
      );
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 5 - j; i++)
          berry((i - 2) * 3.7 + j * 1.85, -6 - j * 3, 2.4);
      break;
    }
    case 3: {
      for (let j = 5; j >= 0; j--) {
        const r = 26 - j * 0.7;
        oval(
          0,
          j * 1.75 - 4,
          r,
          20,
          ramp(-24, 0, 25, 8, "#af4813", "#ffbd49", "#dc7518", "#973407"),
        );
        line(
          `M${-r + 1} ${j * 1.75}q${r - 1} 29 ${2 * r - 2} 0`,
          0.65,
          "#ffe48b91",
        );
      }
      relief(
        "#ffbe45",
        (x, y) => {
          const a = atan2(y + 4, x),
            r = hypot(x, (y + 4) * 1.27);
          return sqrt(max(0, 21 - (r - 21.7) ** 2)) * (1 + 0.16 * sin(a * 26));
        },
        0.28,
        18,
      );
      relief("#ffb41a", dome(0, -4, 19, 14.6, 8), 0.69, 6, () => {
        scatter(18, 0, -4, 16, 12, (x, y) => {
          const r = 0.6 + random() * 3;
          oval(
            x,
            y,
            r,
            r * 0.72,
            radial(x, y, r, "#9f3300", "#cf4b00", "#ff9e0000"),
          );
        });
      });
      shine(-9, -10, 4);
      break;
    }
    case 4: {
      relief("#8ab935", dome(0, 2, 26, 23, 21, 2.3), 0.04, 33);
      scatter(420, 0, 1, 24, 20, (x, y, i) =>
        oval(x, y, 0.36, 0.28, i % 2 ? "#f8ff9585" : "#28570065"),
      );
      oval(1, -10, 12, 6, "#3645006b");
      for (let j = 0; j < 3; j++)
        bead(
          -2,
          -12 - j * 3.4,
          11 - j * 2.5,
          4.7,
          "#fffef7",
          "#fff4cf",
          "#d5a875",
          -0.13,
        );
      leaf(3, -15, -0.27);
      leaf(5, -14, 0.5, 0.85);
      bead(-3, -20, 4.3, 3.2, "#f57852", "#aa2231", "#520f25", -0.47);
      break;
    }
    case 5: {
      relief("#9650cd", dome(0, 0, 26, 22, 17, 3), 0.15, 17);
      oval(
        0,
        -4,
        25,
        18,
        ramp(-6, -21, 3, 15, "#efd2ff", "#c988eb", "#ab5bdf"),
      );
      spiral(0, -4, 21, 14, 5.4, "#8842b9");
      spiral(-0.4, -4.65, 21, 14, 4.6, "#fff5d8");
      scatter(183, 0, -4, 23, 16, (x, y, i) =>
        oval(
          x,
          y,
          0.15 + random() * 0.4,
          0.29,
          i % 2 ? "#72318566" : "#ffedff8a",
        ),
      );
      line("M-21 6Q-4 23 20 7", 1, "#ffe5ff69");
      break;
    }
    case 6:
    case 19: {
      const iced = type === 19;
      const ring = (x: number, y: number) =>
        sqrt(max(0, 8.65 ** 2 - (hypot(x, y) - 18) ** 2));
      relief("#ed8c28", ring, 0.25, 15, () => {
        scatter(900, 0, 0, 27, 27, (x, y, i) =>
          oval(x, y, 0.32, 0.45, i % 2 ? "#85290766" : "#ffe198cc"),
        );
      });
      if (iced) {
        relief(
          "#ff78ac",
          (x, y) => {
            const a = atan2(y, x),
              r = hypot(x, y);
            const drip = (0.5 + 0.5 * cos(9 * a + sin(7 * a))) ** 3;
            const edge = 23.7 + drip * 2.7 - 1.3 * sin(a) + 0.35 * cos(a * 6);
            const depth = min(edge - r, r - 10.5 - 0.7 * cos(6 * a));
            return depth > 0
              ? ring(x, y) * 0.78 + sqrt(min(depth, 2)) * 1.4
              : 0;
          },
          0.62,
          4,
        );
        const candies = ["#fff9da", "#62f6ed", "#ffdd24", "#ec2949", "#9756f8"];
        for (let i = 0; i < 34; i++) {
          const a = (tau * i) / 34,
            r = 14.4 + random() * 7;
          local(r * cos(a), r * sin(a), random() * Math.PI, () => {
            line("M-1 .6h2.5", 1.65, "#92225083");
            line("M-1 0h2.5", 1.56, candies[i % 5]);
            line("M-1 -.35h1.6", 0.37, "#fffedecc");
          });
        }
      } else {
        for (let i = 0; i < 155; i++) {
          const a = random() * tau,
            r = 11 + random() * 14;
          local(r * cos(a), r * sin(a), random() * Math.PI, () => {
            const w = 0.38 + random() * 0.9;
            c.fillStyle = ramp(0, 0, w, w, "#fffff6", "#fffbdc", "#eba351");
            c.fillRect(0, 0, w, w);
          });
        }
      }
      break;
    }
    case 7: {
      const wedge =
        "M-27 12L-4 -24Q0 -29 4 -24L27 12Q28 15 25 17Q0 31 -25 17Q-28 15 -27 12";
      local(0, 3, 0, () =>
        fill(
          wedge,
          ramp(-25, 0, 27, 6, "#166835", "#80c932", "#21862f", "#125734"),
        ),
      );
      fill(wedge, ramp(-16, -10, 20, 20, "#cff454", "#65bf32", "#188530"));
      fill(
        "M-26 11L-4 -24Q0 -29 4 -24L26 11Q0 29 -26 11",
        ramp(-25, 10, 28, 12, "#e3ff9e", "#fffbce", "#97d560"),
      );
      fill(
        "M-24 8L-4 -24Q0 -29 4 -24L24 8Q0 25 -24 8",
        radial(-8, -13, 35, "#ff9274", "#ff3a43", "#dd0d2a"),
      );
      line("M-23 7L-3 -23Q0 -27 4 -23", 1.15, "#ffdbb9b0");
      line("M3 -23L23 8", 1.7, "#ae112277");
      scatter(120, 0, 1, 15, 12, (x, y) => oval(x, y, 0.29, 0.5, "#ffba9580"));
      for (const [x, y] of [
        [0, -14],
        [-6, -6],
        [6, -6],
        [-14, 5],
        [-4, 7],
        [7, 6],
        [15, 3],
      ]) {
        oval(x, y + 0.45, 2.1, 3.55, "#ff8778", x * 0.04);
        bead(x, y, 1.67, 2.83, "#885243", "#341621", "#140c12", x * 0.04);
      }
      shine(-11, 0, 2.7, -0.94);
      line("M-16 17Q-5 22 8 20", 0.8, "#f1ff9999");
      break;
    }
    case 8: {
      oval(0, 3, 26, 23, ramp(-23, 0, 24, 8, "#a45225", "#f6bb74", "#b16430"));
      relief("#ffe1ad", dome(0, -2, 26, 23, 8), 0.3, 11);
      for (const [x, y] of holes(type)) {
        oval(x, y - 1, 5.22, 5.8, "#fff8ce");
        oval(
          x,
          y - 1.4,
          4.95,
          5.65,
          ramp(x, y - 7, x, y + 4, "#8e4520", "#c47a3c", "#f6c374"),
        );
        c.globalCompositeOperation = "destination-out";
        oval(x, y, 4, 4, "black");
        c.globalCompositeOperation = "source-over";
      }
      scatter(75, 0, -1, 24, 21, (x, y) => {
        if (holes(type).every(([u, v]) => hypot(u - x, v - y) > 6))
          oval(x, y, 0.45, 0.32, "#e496497d");
      });
      break;
    }
    case 9: {
      oval(0, 11, 22, 15, ramp(0, 7, 0, 26, "#53220f", "#ad663b", "#efd095"));
      for (let i = -8; i <= 8; i++)
        line(`M${i} 9L${i * 2.1} ${25 - abs(i)}`, 0.67, "#6c351dab");
      relief("#9b4d2d", dome(0, -3, 26, 22, 20), 0.36, 15, () => {
        scatter(85, 0, -3, 23, 20, (x, y) =>
          oval(x, y, 0.42, 0.88, "#f9c48b88", x * 0.052),
        );
      });
      for (const a of [-0.65, 0.65])
        local(0, -5, a, () => {
          fill(
            "M-21 0Q0 -9 21 0Q0 8 -21 0",
            ramp(0, -5, 0, 4, "#562112", "#d99951", "#fff1bb", "#fbd8a2"),
          );
          fill("M-20 0Q0 -1 20 0Q0 6 -20 0", "#fff2c8");
        });
      break;
    }
    case 10: {
      relief("#fff0d3", dome(0, 0, 26, 26, 23), 0.35, 11, () => {
        for (let i = -2; i <= 2; i++)
          local(i * 7, 3, -0.32, () => {
            fill(
              "M-2 -14Q2 -5 0 12Q5 -4 -2 -14",
              ramp(0, -12, 0, 11, "#f49d3600", "#ec8d2fbb", "#d65e0000"),
            );
          });
        scatter(66, 0, 0, 24, 24, (x, y) => oval(x, y, 0.37, 0.5, "#c1702e84"));
      });
      scatter(16, -1, -1, 21, 19, (x, y) =>
        local(x, y, random() * Math.PI, () => {
          fill(
            "M-2 -1H1L2 1L-1 1.3Z",
            ramp(0, -1, 0, 1, "#c5ee5d", "#348329", "#136735"),
          );
        }),
      );
      shine(-14, -11, 3.7, -0.81);
      break;
    }
    case 11: {
      relief("#e74f51", dome(0, 0, 26, 20, 17, 3.2), 0.4, 9, () => {
        for (let i = -3; i <= 2; i++)
          local(i * 10, 0, -0.19, () => {
            line("M-4 -22C6 -10 -6 1 3 22", 3.9, "#ffe2cd");
            line("M1 -17Q-6 -7 -5 10M0 1Q6 4 6 16", 1.2, "#ffd2bb");
            line("M-2 -21L4 -7", 0.8, "#fffbe8");
          });
      });
      oval(
        14,
        0,
        12,
        19,
        ramp(8, -17, 20, 14, "#fff1c8", "#ffb495", "#cf5044"),
      );
      oval(14, 0, 10, 16, radial(14, 1, 18, "#930c2a", "#ef5051"));
      spiral(14, 0, 9, 15, 2.9, "#ffdebf");
      shine(-11, -12, 4, 0.15);
      break;
    }
    case 12:
    case 15: {
      const pepper = type === 15;
      fill(
        "M-34 -2H29L35 0L29 2H-34Z",
        ramp(0, -2, 0, 2, "#b76421", "#ffe698", "#e59d48", "#974620"),
      );
      line("M-33 -.9H30", 0.44, "#fff7c4");
      for (let i = 0; i < 4; i++)
        local(-18 + i * 12, cos(i * 2), sin(i * 4) * 0.17, () => {
          const block =
            "M-6 -6Q-7 -12 0 -12Q7 -12 6 -5L7 6Q6 12 0 11Q-6 13 -6 6Z";
          fill(
            block,
            ramp(
              0,
              -12,
              1,
              12,
              ...(pepper
                ? ["#378819", "#b5e632", "#51b215", "#136424", "#61ab22"]
                : ["#933004", "#ffbb58", "#d55212", "#81200a", "#c45713"]),
            ),
          );
          c.save();
          c.clip(new Path2D(block));
          if (pepper) {
            for (let j = 0; j < 3; j++) {
              const y = j * 7 - 8;
              line(`M-7 ${y}q6 -4 14 -1`, 1.5, "#18570a69");
              line(`M-6 ${y + 1}q5 -3 12 -1`, 1, "#edff8d96");
            }
            scatter(15, 0, 0, 6, 11, roast);
          } else {
            fill(
              "M-7 -9Q0 -3 7 -5V-1Q2 0 -7 -5Z",
              ramp(0, -9, 0, 0, "#ffe398", "#fff2a8", "#ef8020"),
            );
            scatter(22, 0, 0, 6, 11, roast);
            scatter(11, 0, 0, 5, 9, (x, y, j) =>
              oval(
                x,
                y,
                0.94,
                0.43,
                j % 2 ? "#ffce5b" : "#ff3b0a",
                random() * 3,
              ),
            );
          }
          c.restore();
          fill(
            "M3 -12Q5 1 2 11Q9 12 6 -7Z",
            ramp(2, 0, 7, 0, "#57230000", "#420d007a"),
          );
          shine(-2, -6, 2.6, -0.22);
        });
      break;
    }
    case 13: {
      oval(0, 0, 31, 12, "#ac5a0c");
      for (let j of [2, -2, 1, -1, 0]) {
        const y = j * 5.2;
        for (let i = 0; i < 9; i++) {
          const x = i * 5.9 - 20 - abs(j) ** 2;
          const hot = random() < 0.16;
          bead(
            x,
            y,
            3.36,
            3.55 - abs(j) * 0.61,
            hot ? "#ffe788" : "#fffdb0",
            hot ? "#db6b13" : j > 0 ? "#ffa907" : "#ffda0b",
            "#b25308",
          );
          if (hot) oval(x + 0.4, y + 0.6, 1.5, 0.83, "#8c300bb7", 0.3);
        }
      }
      for (const a of [-0.47, 0.37, 0.9]) leaf(-31, 1, a, 1.35);
      break;
    }
    case 14: {
      const drum = dome(-7, 1, 19.5, 19, 16);
      const tip = dome(9, 6, 17, 9, 9);
      relief(
        "#d96018",
        (x, y) => {
          const v = y + 0.66 * x;
          return (
            max(drum(x, y), tip(x, v)) * (1 + 0.025 * sin(y * 0.88) * cos(x))
          );
        },
        0.8,
        12,
        () => {
          scatter(115, -3, 0, 26, 18, roast);
          for (let j = -1; j <= 1; j++)
            local(-8 + j * 8, -2 + j * 2, -0.7, () => {
              fill(
                "M0 -10Q-5 0 0 9Q4 0 0 -10",
                ramp(-2, 0, 2, 0, "#762000", "#8e2600", "#ffb03a"),
              );
            });
        },
      );
      scatter(13, -6, 2, 15, 14, sesame);
      line("M5 13Q12 11 21 0", 1.3, "#ffbc597d");
      shine(-18, -6, 3.6, -0.94);
      break;
    }
    case 16:
    case 18: {
      const eel = type === 18;
      relief("#fff3db", dome(0, 5, 25, 16, 14, 3.4), 0.12, 10, () =>
        rice(0, 6, 26, 16, 210),
      );
      const fish = dome(0, -6, 27, 14.5, 12, 3.6);
      relief(
        eel ? "#ac4414" : "#ff6935",
        (x, y) => {
          const v = y - 0.003 * x * x;
          return fish(x, v) * (1 + 0.033 * cos((x + y * 0.32) * 0.83));
        },
        eel ? 0.83 : 0.58,
        6,
        () => {
          for (let j = -4; j < 4; j++)
            local(j * 8, -6, -0.29, () => {
              if (eel) {
                line("M-2 -14Q3 2 -2 16", 3.4, "#541204bb");
                line("M1 -14Q6 3 1 15", 1.5, "#ffad35");
                scatter(13, 0, 0, 5, 14, roast);
              } else {
                line("M-3 -18Q2 -4 -1 2L1 18", 2.5, "#ffdbb5");
                line("M0 0Q3 5 2 16", 0.8, "#fff3cd");
              }
            });
          line("M-22 4Q0 8 23 3", 0.88, eel ? "#fd8811" : "#fff0c5");
        },
      );
      if (eel) {
        fill(
          "M-8 -20Q-9 -2 -6 20Q-1 22 7 20Q4 1 6 -20Z",
          ramp(0, -21, 2, 21, "#172219", "#456351", "#1b372a", "#0a181a"),
        );
        scatter(11, 14, -6, 8, 11, sesame);
        scatter(8, -16, -5, 6, 10, sesame);
      }
      shine(-17, -12, 4, -0.17);
      break;
    }
    case 17: {
      const triangle =
        "M-26 8L-9 -20Q-1 -32 9 -20L26 8Q33 22 14 23H-13Q-32 24 -26 8Z";
      fill(triangle, ramp(-21, -9, 21, 16, "#fff9da", "#f4dfbc", "#b9855a"));
      local(-2, -2, 0, () => {
        fill(triangle, radial(-10, -12, 38, "#fffffb", "#fffbea", "#edd6b8"));
        c.save();
        c.clip(new Path2D(triangle));
        rice(0, 3, 28, 26, 255);
        c.restore();
      });
      fill(
        "M-12 3Q0 1 10 3L12 23Q2 26 -11 23Z",
        ramp(-11, 0, 12, 3, "#18332b", "#426858", "#1c352d", "#101c1a"),
      );
      scatter(40, 0, 13, 9, 9, (x, y) =>
        oval(x, y, 0.55, 1.1, "#9fbd7d5e", 0.2),
      );
      berry(-2, -12, 5);
      for (let i = 0; i < 6; i++)
        oval((i - 2.5) * 3.3, -4 + sin(i * 2) * 2, 1.25, 0.68, "#503424", i);
      break;
    }
    case 20: {
      const edge = (x: number, y: number) => {
        const a = atan2(y, x);
        return (
          25 + 1.9 * sin(5 * a) + 1.2 * sin(3 * a) + cos(7 * a) - hypot(x, y)
        );
      };
      relief(
        "#fff7e9",
        (x, y) => sqrt(max(0, min(6, edge(x, y)))) * 2,
        0.16,
        6,
        () => {
          for (let x = -29; x < 29; x += 0.34)
            for (let y = -29; y < 29; y += 0.34)
              if (abs(edge(x, y) - 0.65) < 0.85 + random() * 0.55)
                oval(x, y, 0.38, 0.38, "#cb6821af");
          scatter(110, 0, 0, 24, 24, (x, y) =>
            oval(x, y, 0.65, 0.46, "#ce8d4960"),
          );
          oval(
            3,
            2,
            17,
            16,
            radial(3, 2, 17, "#c56821", "#d89741", "#d0710a00"),
          );
        },
      );
      relief("#ff9c00", dome(2, -1, 14.6, 14, 12), 0.93, 2);
      shine(-5, -8, 3.8, -0.63);
      break;
    }
    case 21: {
      // Lacquered breast, folded wing and two raised drumsticks.
      const body = dome(-4, 1, 23, 18.5, 19);
      const wing = dome(-11, 6, 13, 7.5, 10);
      const leg = dome(11, 6, 11, 10, 12);
      const far = dome(10, -10, 10, 9, 11);
      const bone = (x: number, y: number, a: number) =>
        local(x, y, a, () => {
          line(
            "M0 6V-6",
            5,
            ramp(-3, 0, 3, 0, "#914015", "#ffe6ac", "#d39953"),
          );
          for (const u of [-2, 2])
            bead(u, -6, 3, 3.2, "#fffbe3", "#efcb85", "#b66a36");
        });
      bone(18, -17, 0.72);
      relief(
        "#b73e0e",
        (x, y) => max(far(x, y), body(x, y)),
        0.95,
        14,
        () => {
          scatter(160, -4, 1, 24, 19, roast);
          oval(-11, -7, 17, 10, radial(-12, -6, 16, "#ff9622", "#ec4d0400"));
        },
      );
      bone(6, 17, -2.75);
      relief(
        "#c9420c",
        (x, y) => max(wing(x, y - 0.26 * x), leg(x, y)),
        0.95,
        15,
        () => {
          scatter(75, 1, 6, 23, 10, roast);
          line("M-19 2Q-12 9 -3 7", 1.4, "#f79429");
        },
      );
      shine(-14, -9, 4.8, -0.34);
      shine(7, 1, 3.1, -0.61);
      leaf(17, 12, -0.98, 0.86);
      leaf(17, 13, 0.36, 0.88);
      berry(18, 13, 4.4);
      berry(13, 16, 3.6);
      break;
    }
  }
}

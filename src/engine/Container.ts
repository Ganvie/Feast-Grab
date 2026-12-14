import { texture } from "./FoodSprites";
import type { Level } from "../data/levels";
const palettes = [
  ["#8c421e", "#ffcf72", "#ffc865", "#bf672c"],
  ["#73301b", "#ffb34d", "#ef5a22", "#991c13"],
  ["#27202a", "#938888", "#514344", "#221b25"],
  ["#872d1b", "#ffd28b", "#f7cd8e", "#a9532c"],
  ["#214575", "#ffe296", "#fff5d4", "#96c7e3"],
  ["#221622", "#ff7328", "#8f221f", "#340e1a"],
];
export function container(level: Level, style: CSSStyleDeclaration) {
  const { theme, id } = level,
    [outline, shine, floor, edge] = palettes[theme],
    dark = (!level.hell && style.getPropertyValue("--rim").trim()) || outline,
    bright =
      (!level.hell && style.getPropertyValue("--rim-shine").trim()) || shine;
  const canvas = texture(720),
    c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.translate(180, 180);
  const round = ![2, 3].includes(theme);
  const rim = (radius: number) => {
    const p = new Path2D();
    if (round) p.arc(0, 0, radius, 0, Math.PI * 2);
    else if (!p.roundRect) p.rect(-radius, -radius, radius * 2, radius * 2);
    else
      p.roundRect(
        -radius,
        -radius,
        radius * 2,
        radius * 2,
        id === 11 ? [radius * 0.8, radius * 0.3] : theme === 2 ? 45 : 72,
      );
    return p;
  };
  function fill(r: number, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.fill(rim(r));
  }
  const metal = c.createLinearGradient(-165, -150, 170, 156);
  [bright, dark, bright, dark, bright].forEach((col, i) =>
    metal.addColorStop(i / 4, col),
  );
  c.save();
  c.translate(0, 5);
  fill(173, "#4a1c18");
  c.restore();
  fill(174, dark);
  fill(171, metal);
  fill(166, bright);
  fill(162, dark);
  const base = c.createRadialGradient(-20, -20, 25, 0, 0, 159);
  base.addColorStop(0, floor);
  base.addColorStop(0.86, floor);
  base.addColorStop(1, edge);
  fill(158, base);
  c.save();
  c.clip(rim(158));
  const line = (
    x: number,
    y: number,
    u: number,
    v: number,
    color: string,
    width: number,
  ) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  if (theme === 0 || theme === 3) {
    c.rotate(theme ? -0.1 : 0.18);
    for (let i = -210; i <= 210; i += theme ? 40 : 17) {
      line(i, -220, i, 220, "#8b451855", 3);
      line(i + 2, -220, i + 2, 220, "#fff1a688", 2);
      if (!theme) line(-210, i, 210, i, "#8b451824", 2);
      else
        for (let j = 0; j < 4; j++)
          line(i + 8 * j, -220, i + 8 * j + 6, 220, "#87320d19", 1);
    }
    if (id === 3) {
      c.strokeStyle = dark;
      c.lineWidth = 6;
      c.stroke(rim(142));
    }
    if (id === 12) {
      line(0, -160, 0, 160, dark, 6);
      line(-160, 0, 160, 0, dark, 6);
    }
  } else if (theme === 2) {
    for (let x = -165; x <= 165; x += id === 8 ? 14 : 24) {
      line(x, -165, x, 165, "#170f18", 7);
      line(x - 2, -165, x - 2, 165, "#9a7662", 2);
    }
  } else if (theme === 4) {
    c.strokeStyle = dark;
    c.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12);
      c.stroke(new Path2D("M0 155Q-28 138 0 115Q28 138 0 155"));
      c.fillStyle = "#3879a6";
      c.fillRect(-3, 128, 6, 15);
    }
    if (id === 15) {
      c.lineWidth = 9;
      c.strokeStyle = "#eeb550";
      c.stroke(rim(151));
    }
  } else {
    if (id === 5) {
      const yin = new Path2D("M0 -160C238 -45 -238 45 0 160H170V-160Z");
      c.fillStyle = "#ffdf9f";
      c.fill(yin);
      c.strokeStyle = bright;
      c.lineWidth = 7;
      c.stroke(yin);
    }
    if (id === 6)
      for (const i of [-52, 52]) {
        line(i, -160, i, 160, dark, 8);
        line(-160, i, 160, i, dark, 8);
        line(i, -160, i, 160, bright, 3);
        line(-160, i, 160, i, bright, 3);
      }
    for (let i = 0; i < 82; i++) {
      c.beginPath();
      c.arc(
        Math.sin(i * 23) * 158,
        Math.cos(i * 7) * 158,
        (i % 6) + 1,
        0,
        Math.PI * 2,
      );
      c.strokeStyle = "#ffb04488";
      c.lineWidth = 2;
      c.stroke();
    }
    if (theme === 5)
      for (let i = 0; i < 25; i++) {
        c.rotate((Math.PI * 2) / 25);
        c.fillStyle = i % 2 ? "#ff7620" : "#ec4012";
        c.fill(new Path2D("M-18 160Q-6 145 -12 119Q0 128 0 142L8 130L18 160Z"));
      }
  }
  c.restore();
  if (round)
    for (let i = 0; i < 36; i++) {
      c.rotate(Math.PI / 18);
      c.fillStyle = theme === 0 ? "#9f4e28" : "#fff8c0";
      c.fillRect(-1.4, 164, 2.8, 6);
    }
  return canvas;
}

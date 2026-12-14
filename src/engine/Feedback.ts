import { foods, type FoodStyle } from "../data/foods";
import type { Item, Point, Result } from "../core/types";
import type { GameRules } from "../core/GameRules";
import { sound } from "./SoundManager";

type C = CanvasRenderingContext2D;
export type Pose = Point & { size: number; angle: number };
type Motion = {
  item: Item;
  from: Pose;
  to: Pose;
  start: number;
  fly: boolean;
  via?: Pose;
};
type Match = {
  group: Motion[];
  time: number;
  center: Pose;
  combo: number;
  score: number;
  bonus: number;
  sounded: boolean;
};
const flight = 270,
  charge = 150,
  slide = 174;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - 4 * (1 - t) ** 3);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const tau = 2 * Math.PI;

function sample(m: Motion, now: number): Pose {
  const elapsed = now - m.start;
  let { from, to } = m;
  let t = clamp(elapsed / (m.fly ? flight : slide));
  if (m.via) {
    if (elapsed < flight + charge) to = m.via;
    else {
      from = m.via;
      t = clamp((elapsed - flight - charge) / slide);
    }
  }
  const k = ease(t),
    arc = m.fly ? 4 * k * (1 - k) : 0;
  return {
    x: mix(from.x, to.x, k) + arc * (from.x < to.x ? -24 : 24),
    y:
      mix(from.y, to.y, k) -
      arc * Math.min(84, 35 + Math.abs(to.y - from.y) * 0.14),
    size: mix(from.size, to.size, k) * (1 + 0.23 * arc),
    angle: from.angle * (1 - k) + arc * (from.x < to.x ? 0.56 : -0.56),
  };
}

const star = new Path2D(
  "M0 -1 Q.15 -.12 .86 0 Q.15 .12 0 1 Q-.15 .12 -.86 0 Q-.15 -.12 0 -1",
);
export function sparkle(
  c: C,
  x: number,
  y: number,
  size: number,
  color: string,
  rotation = 0,
) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(size, size);
  c.fillStyle = color;
  c.fill(star);
  c.scale(0.52, 0.52);
  c.fillStyle = "#fffde2";
  c.fill(star);
  c.restore();
}

function spray(
  c: C,
  point: Point,
  t: number,
  burst = false,
  feathers = false,
  color: string = "#fff090",
) {
  c.save();
  c.translate(point.x, point.y);
  const k = 1 - (1 - t) ** 3,
    radius = (burst ? 97 : 55) * k;
  c.globalAlpha = 1 - t;
  c.shadowColor = "#ff9900";
  c.shadowBlur = 8;
  c.strokeStyle = "#ffcb19";
  c.lineWidth = 6 * (1 - t);
  c.beginPath();
  c.arc(0, 0, radius, 0, tau);
  c.stroke();
  c.strokeStyle = "#fffddd";
  c.lineWidth = 2;
  c.stroke();
  c.shadowBlur = 0;
  if (burst) {
    const flash = c.createRadialGradient(0, 0, 0, 0, 0, radius + 1);
    flash.addColorStop(0, "#fffde3");
    flash.addColorStop(0.36, "#ffda3a99");
    flash.addColorStop(1, "#ff9a0000");
    c.fillStyle = flash;
    c.fill();
  }
  for (let i = 0; i < (burst ? 32 : 10); i++) {
    const a = i * 2.4,
      r = radius * (0.47 + ((i * 7) % 13) / 13);
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r + (burst ? -82 * t + 91 * t * t : -10 * t);
    if (feathers && i % 4 === 0) {
      c.save();
      c.translate(x, y);
      c.rotate(a + 5 * t);
      c.fillStyle = "white";
      c.strokeStyle = "#cd9190";
      c.lineWidth = 0.8;
      const plume = new Path2D(
        "M-2 9 Q-8 -3 4 -13 Q8 -5 4 0 L1 1 L4 2 Q3 7 -2 9Z",
      );
      c.fill(plume);
      c.stroke(plume);
      c.stroke(new Path2D("M-4 12 Q-1 7 2 -6"));
      c.restore();
    } else
      sparkle(
        c,
        x,
        y,
        (burst ? 7 : 4) + (i % 4) * 1.8,
        i % 3 === 0 ? color : i % 2 ? "#ffb000" : "#ffe735",
        a + t * 3,
      );
  }
  c.restore();
}

function label(
  c: C,
  text: string,
  color: string | CanvasGradient,
  size: number,
) {
  c.font = "900 " + size + 'px "Microsoft YaHei",sans-serif';
  c.textAlign = "center";
  c.lineJoin = "round";
  c.lineWidth = 6;
  c.strokeStyle = "#883417";
  c.strokeText(text, 0, 1);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
}

// The rules commit immediately. These short-lived tracks own only the visual
// positions, so even a second pick during a flight can start at the current pose.
export class Feedback {
  private c: C;
  private rack = new Map<number, Motion>();
  private matches: Match[] = [];
  private taps: (Point & { time: number })[] = [];
  private until = 0;
  private width = 0;
  private height = 0;
  constructor(
    private canvas: HTMLCanvasElement,
    private fly: (
      item: Item,
      p: Pose,
      t: number,
      cheer: number,
      style: FoodStyle,
      now: number,
    ) => void,
  ) {
    this.c = canvas.getContext("2d")!;
  }
  reset() {
    this.rack.clear();
    this.matches = [];
    this.taps = [];
    this.until = 0;
    this.canvas.removeAttribute("data-moving");
    this.c.clearRect(0, 0, this.width, this.height);
  }
  transition(
    g: GameRules,
    old: Item[][],
    r: Result,
    now: number,
    originOf: (item: Item) => Pose,
    picked?: Item,
    tap?: Point,
  ) {
    const el = this.canvas,
      rect = el.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (rect.width !== this.width || rect.height !== this.height) {
      this.reset();
      this.width = rect.width;
      this.height = rect.height;
      el.width = Math.ceil(this.width * ratio);
      el.height = Math.ceil(this.height * ratio);
      this.c.scale(ratio, ratio);
    }
    const slots = ["slot", "prep"].map((attr) =>
      Array.from(
        el.parentElement!.querySelectorAll("[data-" + attr + "]"),
        (cell) => {
          const d = cell.getBoundingClientRect();
          return {
            x: d.left + d.width / 2 - rect.left,
            y: d.top + d.height / 2 - rect.top,
            size: d.width - (attr === "prep" ? 2 : 0),
            angle: 0,
          };
        },
      ),
    );
    const prev = new Map<number, Pose>();
    old.forEach((row, j) =>
      row.forEach((item, i) => prev.set(item.id, slots[j][i])),
    );
    const route = (item: Item, to: Pose, via?: Pose): Motion => {
      const track = this.rack.get(item.id);
      if (
        track &&
        track.to.x === to.x &&
        track.to.y === to.y &&
        !via &&
        !track.via
      )
        return track;
      const origin = prev.get(item.id);
      const from = track ? sample(track, now) : (origin ?? originOf(item));
      const fly = item === picked || !origin;
      if (item === picked)
        this.taps.push({
          x: tap ? tap.x - rect.left : from.x,
          y: tap ? tap.y - rect.top : from.y,
          time: now,
        });
      return { item, from, to, start: now, fly, via };
    };
    const next = new Map<number, Motion>();
    const cleared = r.cleared ?? [];
    const first =
      r.index !== undefined
        ? r.index - 2
        : Math.min(4, Math.max(0, old[0].indexOf(cleared[0])));
    [g.dock, g.staging].forEach((row, j) =>
      row.forEach((item, i) => {
        const via =
          j === 0 && cleared.length && i >= first && i + 3 < slots[0].length
            ? slots[0][i + 3]
            : undefined;
        next.set(item.id, route(item, slots[j][i], via));
      }),
    );
    if (cleared.length) {
      const group = cleared.map((p, i) => route(p, slots[0][first + i]));
      this.matches.push({
        group,
        center: slots[0][first + 1],
        time: now + flight + charge,
        combo: g.combo,
        score: 100 * g.multiplier,
        bonus: g.level.bonusSeconds,
        sounded: false,
      });
    }
    this.rack = next;
    this.until = Math.max(
      this.until,
      now + (cleared.length ? flight + charge + slide : flight),
    );
    el.setAttribute("data-moving", "");
  }
  private food(m: Motion, now: number, style: FoodStyle, match?: Match) {
    const c = this.c,
      p = sample(m, now);
    const t = clamp((now - m.start) / flight);
    const cheer = match ? clamp(1 - (match.time - now) / charge) : 0;
    if (m.fly && t < 1) {
      c.save();
      c.shadowColor = "#ffb500";
      c.shadowBlur = 7;
      for (let i = 14; i > 0; i--) {
        const q = sample(m, now - i * 6);
        c.globalAlpha = (1 - i / 15) * Math.min(1, (1 - t) * 5);
        sparkle(
          c,
          q.x + Math.sin(i * 4) * 11,
          q.y + Math.cos(i * 3) * 9,
          4 + (i % 5),
          i % 2 ? "#ffb300" : "#fff379",
          i + t,
        );
      }
      c.restore();
    }
    this.fly(
      m.item,
      {
        x: mix(p.x, match?.center.x ?? p.x, cheer ** 3),
        y: p.y - Math.sin(cheer * Math.PI) * 13,
        size:
          p.size * (1 + 0.34 * Math.sin(cheer * Math.PI) - 0.52 * cheer ** 4),
        angle: p.angle,
      },
      m.fly ? t : 1,
      cheer,
      style,
      now,
    );
  }
  get moving() {
    return !!this.until || !!this.matches.length || !!this.taps.length;
  }

  draw(now: number, style: FoodStyle) {
    if (!this.until && !this.matches.length && !this.taps.length) return;
    const c = this.c,
      goose = style === "goose";
    c.clearRect(0, 0, this.width, this.height);
    if (this.until && now >= this.until) {
      this.canvas.removeAttribute("data-moving");
      if (!this.matches.length && this.taps.length) sound.play("drop");
      this.until = 0;
      this.rack.clear();
    }
    this.taps = this.taps.filter((tap) => now - tap.time < 430);
    for (const tap of this.taps) {
      const t = clamp((now - tap.time) / 430);
      if (t < 0.65) spray(c, tap, t / 0.65);
      if (goose) {
        c.save();
        c.translate(
          Math.min(this.width - 38, Math.max(38, tap.x + 20)),
          tap.y - 36 - 46 * t,
        );
        c.rotate(-0.14);
        c.globalAlpha = clamp((1 - t) * 4);
        const scale =
          0.7 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 2)) + 0.3 * t;
        c.scale(scale, scale);
        c.fillStyle = "#fffdf4";
        c.strokeStyle = "#883417";
        c.lineWidth = 2.6;
        const bubble = new Path2D(
          "M-15 -24H14A15 15 0 0 1 14 6H-4L-15 14L-13 6H-15A15 15 0 0 1 -15 -24Z",
        );
        c.fill(bubble);
        c.stroke(bubble);
        c.translate(3, -2);
        label(c, "嘎！", "#ffda4e", 18);
        c.restore();
      }
    }
    for (const m of this.rack.values()) this.food(m, now, style);
    this.matches = this.matches.filter((m) => now - m.time < 740);
    for (const match of this.matches) {
      const { time, center, group, combo, bonus, score } = match;
      const age = now - time;
      if (age < 0) {
        for (const m of group) this.food(m, now, style, match);
        continue;
      }
      const type = group[0].item.foodType;
      if (!match.sounded) {
        match.sounded = true;
        sound.play("clear", combo);
        if (goose) sound.honk(type, combo);
      }
      if (age < 490) spray(c, center, age / 490, true, goose, foods[type][2]);
      // Keep the newest count readable during very fast chains.
      if (this.matches.some((other) => other.time > time && other.time <= now))
        continue;
      const t = age / 740;
      c.save();
      c.globalAlpha = clamp((1 - t) * 3);
      c.translate(this.width / 2, center.y - 88 - 85 * t);
      c.rotate(-0.07);
      const scale = 0.94 + 0.19 * Math.sin(Math.min(1, t * 3) * Math.PI);
      c.scale(scale, scale);
      const gold = c.createLinearGradient(0, -28, 0, 3);
      gold.addColorStop(0, "white");
      gold.addColorStop(0.5, "#fff264");
      gold.addColorStop(1, "#ff8b26");
      if (combo > 1) {
        c.save();
        c.translate(0, -35);
        label(
          c,
          combo + "连击" + (combo >= 3 ? "·绝味！" : "！"),
          combo >= 3 ? "#94ffea" : "#fff2a1",
          25,
        );
        c.restore();
      }
      label(c, "+" + score + (bonus ? "  +" + bonus + "s" : ""), gold, 32);
      c.restore();
    }
  }
}

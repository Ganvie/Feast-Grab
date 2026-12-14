import { GameRules } from "../core/GameRules";
import type { Action, Item, Point } from "../core/types";
import { hellBonusSeconds } from "../data/levels";
import type { FoodStyle } from "../data/foods";
import { coverage, hit, fog, layerScale } from "../core/geometry";
import { platform } from "../platform/platform";
import { PhysicsWorld } from "./PhysicsWorld";
import { container } from "./Container";
import { foodURL, sprite, foodShadow } from "./FoodSprites";
import { sound } from "./SoundManager";

export class GameEngine {
  private ctx: CanvasRenderingContext2D;
  private pot: HTMLCanvasElement;
  private world?: PhysicsWorld;
  private shown: Item[] = [];
  private ratios: number[] = [];
  private start = 0;
  private frame = 0;
  private last = 0;
  private duration = 0;
  private peek?: number;
  private press?: { id: number; at: number; x: number; y: number };
  private glow = new Map<number, number>();
  private dirty = true;
  private lastBuzz = 0;
  private effects = new Set<HTMLElement>();
  private flights = new Map<number, HTMLElement>();
  constructor(
    private canvas: HTMLCanvasElement,
    readonly g: GameRules,
    private haptic: boolean,
    private foodStyle: FoodStyle,
    private update: (message?: string) => void,
  ) {
    canvas.width = canvas.height = 720;
    this.ctx = canvas.getContext("2d")!;
    this.ctx.scale(2, 2);
    this.pot = container(g.level, getComputedStyle(canvas));
    this.throwFood([]);
    canvas.onpointerdown = this.down;
    canvas.onpointermove = this.move;
    canvas.onpointerup = this.up;
    canvas.onpointercancel = this.cancel;
    this.frame = requestAnimationFrame(this.loop);
  }
  setFoodStyle(style: FoodStyle) {
    if (style === this.foodStyle) return;
    this.foodStyle = style;
    this.dirty = true;
    if (!this.world && this.g.phase === "paused") this.draw(this.last, 0);
  }
  private throwFood(from: Item[]) {
    this.world = new PhysicsWorld(this.g.board, from);
    this.start = performance.now();
    this.duration = from.length ? 800 : 640;
    this.cancel();
    this.measure();
  }
  private measure(previous: Item[] = []) {
    // Settled poses are immutable. A pick changes coverage only within reach
    // of its old position. A shuffle deals new objects and refreshes all.
    const board = this.g.board;
    const removed = previous.filter((p) => !board.includes(p));
    const changed = removed.concat(board.filter((p) => !previous.includes(p)));
    this.ratios = board.map((p, i) => {
      const old = previous.indexOf(p);
      if (
        old >= 0 &&
        !changed.some((q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < 80 ** 2)
      )
        return this.ratios[old];
      return coverage(board, i);
    });
    this.dirty = true;
    return removed;
  }
  private down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || this.g.phase !== "playing") return;
    sound.unlock();
    const r = this.canvas.getBoundingClientRect();
    const item = hit(this.shown, {
      x: ((e.clientX - r.left) * 360) / r.width,
      y: ((e.clientY - r.top) * 360) / r.height,
    });
    if (!item) return;
    this.canvas.setPointerCapture(e.pointerId);
    this.press = {
      id: item.id,
      at: performance.now(),
      x: e.clientX,
      y: e.clientY,
    };
  };
  private move = (e: PointerEvent) => {
    if (
      e.isPrimary &&
      this.press &&
      Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 12
    )
      this.cancel();
  };
  private cancel = () => {
    this.press = undefined;
    this.peek = undefined;
    this.dirty = true;
  };
  private up = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    this.move(e);
    const p = this.press;
    this.cancel();
    if (p && (!this.g.level.hell || performance.now() - p.at < 250))
      this.send({ kind: "pick", source: "board", id: p.id });
  };
  private effect(el: HTMLElement, frames: Keyframe[], duration: number) {
    const root = this.canvas.parentElement!;
    root.appendChild(el);
    this.effects.add(el);
    const anim = el.animate(frames, { duration, easing: "ease-out" });
    anim.onfinish = () => {
      this.effects.delete(el);
      el.remove();
    };
  }
  private fly(
    item: Item,
    index: number,
    source: "board" | "staging",
    clear: boolean,
  ) {
    const r = this.canvas.getBoundingClientRect(),
      s = r.width / 360;
    const origin =
      source === "board"
        ? { x: item.x * s, y: item.y * s }
        : this.center('[data-stage="' + item.id + '"]');
    const dest = this.center('[data-slot="' + index + '"]');
    const el = document.createElement("img");
    el.src = foodURL(item.foodType, this.foodStyle);
    el.style.cssText =
      "position:absolute;pointer-events:none;width:54px;height:54px;z-index:6;left:-27px;top:-27px";
    const pos = (x: number, y: number, k: number) => ({
      transform: "translate(" + x + "px," + y + "px) scale(" + k + ")",
    });
    this.flights.set(item.id, el);
    this.effect(
      el,
      [
        pos(origin.x, origin.y, 1),
        pos((origin.x + dest.x) / 2, (origin.y + dest.y) / 2 - 65, 1.3),
        pos(dest.x, dest.y, 0.78),
      ],
      250,
    );
    el.getAnimations()[0]
      .finished.then(() => {
        if (this.flights.get(item.id) !== el) return;
        this.flights.delete(item.id);
        if (!clear && this.g.phase === "playing") sound.play("drop");
      })
      .catch(() => {});
  }
  private center(query: string): Point {
    const r = this.canvas.getBoundingClientRect(),
      b = document.querySelector(query)!.getBoundingClientRect();
    return {
      x: b.left + b.width / 2 - r.left,
      y: b.top + b.height / 2 - r.top,
    };
  }
  private burst(index: number) {
    const dest = this.center('[data-slot="' + Math.max(0, index - 1) + '"]');
    for (let i = 0; i < 15; i++) {
      const el = document.createElement("i");
      el.style.cssText =
        "position:absolute;z-index:7;pointer-events:none;border-radius:40%;width:9px;height:12px;background:" +
        ["#ff9315", "#ffeb44", "#fff9bc", "#ff5437"][i % 4] +
        ";left:" +
        dest.x +
        "px;top:" +
        dest.y +
        "px";
      this.effect(
        el,
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.32, transform: "translate(0,0)" },
          {
            opacity: 0,
            transform:
              "translate(" +
              Math.cos(i * 4) * 75 +
              "px," +
              (Math.sin(i * 4) * 62 - 42) +
              "px) rotate(150deg)",
          },
        ],
        690,
      );
    }
    const text = document.createElement("strong");
    text.style.cssText =
      "position:absolute;z-index:8;pointer-events:none;top:60%;left:0;width:100%;text-align:center;font-size:25px;color:#ffed6d;text-shadow:0 2px 2px #5f1d0a,0 0 6px #6c1800";
    text.textContent =
      (this.g.combo > 1
        ? this.g.combo + " 连击 ×" + this.g.multiplier
        : "完美三消！") + (this.g.level.hell ? `  +${hellBonusSeconds}s` : "");
    this.effect(
      text,
      [
        { transform: "scale(.6)" },
        { transform: "scale(1.2) translateY(-12px)", offset: 0.32 },
        { transform: "translateY(-75px)", opacity: 0 },
      ],
      820,
    );
  }
  send = (action: Action) => {
    const g = this.g,
      now = performance.now(),
      phase = g.phase,
      seconds = Math.ceil(g.left / 1000);
    const before = action.kind === "tick" ? [] : g.board.slice();
    const picked =
      action.kind === "pick"
        ? g[action.source].find((p) => p.id === action.id)
        : undefined;
    const undo = g.lastPick;
    const r = g.dispatch(action, now);
    if (phase !== g.phase) {
      this.cancel();
      if (g.phase === "paused") {
        this.last = now;
        sound.stop();
      }
      if (g.phase === "dealing" || g.phase === "shuffling") {
        if (action.kind === "resume") this.start += now - this.last;
        else this.throwFood(g.phase === "shuffling" ? before : []);
      }
      if (g.ended) {
        this.measure();
        this.draw(now, 0);
      }
      if (g.ended) sound.play(g.phase === "won" ? "won" : "lost");
    }
    if (action.kind === "tick") {
      const next = Math.ceil(g.left / 1000);
      if (next !== seconds || phase !== g.phase) {
        if (next <= 10 && next > 0) sound.play("tick");
        this.update();
      }
      return;
    }
    if (!r.ok) {
      this.update(r.message);
      return;
    }
    if (action.kind === "pick" && picked) {
      this.fly(picked, r.index!, action.source, !!r.cleared?.length);
      sound.play("pick");
    } else if (action.kind === "undo" && undo) {
      this.flights.get(undo.item.id)?.remove();
      this.flights.delete(undo.item.id);
      sound.play("tool");
    } else if (action.kind === "shuffle") sound.play("shuffle");
    else if (
      action.kind === "magnet" ||
      action.kind === "pop" ||
      action.kind === "revive"
    )
      sound.play("tool");
    if (r.cleared?.length) {
      sound.play("clear", g.combo);
      this.burst(r.index ?? 4);
    }
    if (
      (picked || r.cleared?.length) &&
      this.haptic &&
      now - this.lastBuzz > 50
    ) {
      platform.buzz(!!r.cleared?.length);
      this.lastBuzz = now;
    }
    if (g.phase === "playing") {
      const removed = this.measure(before);
      if (picked || r.cleared?.length)
        for (const p of g.board) {
          if (removed.some((b) => Math.hypot(p.x - b.x, p.y - b.y) < 56))
            this.glow.set(p.id, now);
        }
    }
    this.update();
  };
  private draw = (now: number, dt: number) => {
    const { ctx: c, g } = this;
    const t = Math.max(0, Math.min(1, (now - this.start) / this.duration));
    if (this.world && t >= 1) {
      this.world = undefined;
      this.send({ kind: "ready" });
    }
    const lift = this.world ? Math.sin(t * Math.PI) : 0;
    c.clearRect(0, 0, 360, 360);
    c.save();
    if (g.phase === "shuffling") c.translate(4 * Math.sin(t * 36) * lift, 0);
    c.drawImage(this.pot, 0, 0, 360, 360);
    c.restore();
    const items = this.world ? this.world.step(dt, t) : g.board;
    const top = items.at(-1)?.layer ?? 0;
    this.shown = items.map((p, i) => {
      c.save();
      const glow = Math.max(
        0,
        1 - (now - (this.glow.get(p.id) ?? -1000)) / 300,
      );
      const angle = p.angle + glow * 0.13 * Math.sin(glow * 10);
      const y = p.y - lift * (17 + 13 * Math.sin(p.id));
      c.translate(p.x, y);
      const scale = layerScale(p.layer);
      c.scale(scale, scale);
      if (this.foodStyle === "model3d") {
        c.save();
        c.translate(1.3 + p.layer * 0.3, 2.2 + p.layer * 0.5 + lift * 6);
        c.rotate(angle);
        c.drawImage(foodShadow(p.foodType), -42, -42, 84, 84);
        c.restore();
      }
      c.rotate(angle);
      const smoke =
        fog(g.level.hell, p.layer, this.ratios[i]) && this.peek !== p.id;
      if (g.guide && p.foodType === g.guideType && p.layer === 2) {
        c.strokeStyle = "#239554";
        c.lineWidth = 7;
        c.beginPath();
        c.arc(0, 0, 29 + Math.sin(now / 180) * 2, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = "#fff758";
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 29 + Math.sin(now / 180) * 2, 0, Math.PI * 2);
        c.stroke();
      }
      if (this.peek === p.id || glow)
        c.filter = "brightness(" + (1.22 + glow * 0.16) + ")";
      else if (
        (g.guide && (p.foodType !== g.guideType || p.layer !== 2)) ||
        (!smoke && this.ratios[i] >= 0.65)
      )
        c.filter = "brightness(.72)";
      else if (!smoke && p.layer < top)
        c.filter = "brightness(" + (1 - (top - p.layer) * 0.05) + ")";
      if (this.foodStyle === "cartoon") {
        c.shadowColor = "#42180888";
        c.shadowBlur = 5;
        c.shadowOffsetY = 5;
      }
      c.drawImage(sprite(p.foodType, smoke, this.foodStyle), -36, -36, 72, 72);
      c.restore();
      if (!glow) this.glow.delete(p.id);
      return { ...p, angle, y };
    });
    for (const [id, start] of this.glow)
      if (now - start >= 300) this.glow.delete(id);
    this.dirty = false;
  };
  private loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    if (this.g.phase === "paused" || this.g.ended) return;
    this.send({ kind: "tick" });
    if (
      this.g.level.hell &&
      this.press &&
      now - this.press.at >= 250 &&
      !this.peek
    ) {
      this.peek = this.press.id;
      this.dirty = true;
    }
    if (this.dirty || this.world || this.glow.size || this.g.guide)
      this.draw(now, Math.max(0, now - this.last));
    this.last = now;
  };
  destroy() {
    cancelAnimationFrame(this.frame);
    this.canvas.onpointercancel =
      this.canvas.onpointerdown =
      this.canvas.onpointermove =
      this.canvas.onpointerup =
        null;
    this.effects.forEach((e) => e.remove());
    this.flights.clear();
  }
}

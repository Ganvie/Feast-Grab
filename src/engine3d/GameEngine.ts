import { GameRules } from "../core/GameRules";
import type { Action, Point } from "../core/types";
import { Feedback } from "../engine/Feedback";
import { sound } from "../engine/SoundManager";
import type { FoodStyle } from "../data/foods";
import { platform } from "../platform/platform";
import { Physics3D, step } from "./Physics3D";
import { Board } from "./Board";
import { Stage } from "./Stage";

export const games = new WeakMap<HTMLCanvasElement, GameEngine>();
export class GameEngine {
  board: Board;
  stage: Stage;
  private feedback: Feedback;
  selected?: number;
  peek = false;
  private press?: Point & { id: number; time: number };
  private frame = 0;
  private last = 0;
  private accumulator = 0;
  private lost = false;
  private repaint = true;
  constructor(
    private canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext,
    private box: HTMLElement,
    overlay: HTMLCanvasElement,
    readonly g: GameRules,
    private haptic: boolean,
    private style: FoodStyle,
    private update: (msg?: string) => void,
    private notice: (s: string) => void,
  ) {
    this.stage = new Stage(canvas, box, context, g.level.theme);
    this.feedback = new Feedback(overlay, (...args) => this.stage.fly(...args));
    this.board = this.deal();
    box.onpointerdown = this.down;
    box.onpointermove = this.move;
    box.onpointerup = this.up;
    box.onpointercancel =
      box.onpointerleave =
      box.onlostpointercapture =
        this.cancel;
    window.addEventListener("blur", this.cancel);
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.restored);
    if (import.meta.env.DEV) games.set(canvas, this);
    this.frame = requestAnimationFrame(this.loop);
  }
  private deal() {
    const g = this.g;
    return new Board(
      new Physics3D(g.level, g.board, g.seed),
      g.board,
      this.stage.pan,
    );
  }
  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
    this.send({ kind: "pause" });
    this.stage.destroy();
    this.notice("画面暂时中断，已暂停计时。正在恢复 3D 画面…");
  };
  private restored = () => {
    const context = this.canvas.getContext("webgl2");
    if (!context) return;
    this.stage = new Stage(this.canvas, this.box, context, this.g.level.theme);
    this.board.rim = this.stage.pan;
    this.lost = false;
    this.notice("");
    this.repaint = true;
  };
  setFoodStyle(style: FoodStyle) {
    this.style = style;
    this.cancel();
    this.repaint = true;
  }
  private cancel = () => {
    this.press = undefined;
    this.peek = false;
    this.selected = undefined;
  };
  private down = (e: PointerEvent) => {
    if (!e.isPrimary) {
      this.cancel();
      return;
    }
    if (e.button !== 0 || this.g.phase !== "playing") return;
    const id = this.stage.pick(this.board, e);
    if (!id) return;
    this.box.setPointerCapture(e.pointerId);
    this.selected = id;
    this.press = { id, time: performance.now(), x: e.clientX, y: e.clientY };
  };
  private move = (e: PointerEvent) => {
    if (!e.isPrimary || this.g.phase !== "playing") return;
    const p = this.press;
    if (p) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) this.cancel();
    } else if (!e.buttons && e.pointerType === "mouse")
      this.selected = this.stage.pick(this.board, e);
  };
  private up = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    this.move(e);
    const p = this.press;
    this.cancel();
    if (
      p &&
      (!this.g.level.hell || performance.now() - p.time < 250) &&
      this.stage.pick(this.board, e) === p.id
    )
      this.send({ kind: "pick", source: "board", id: p.id }, p);
  };
  send = (action: Action, tap?: Point) => {
    if (this.lost && action.kind !== "pause") return;
    const g = this.g,
      now = performance.now(),
      phase = g.phase,
      seconds = Math.ceil(g.left / 1000);
    const tick = action.kind === "tick";
    const old = tick ? [] : [g.dock.slice(), g.staging.slice()];
    const before = tick ? [] : g.board.slice();
    const picked =
      action.kind === "pick"
        ? g[action.source].find((item) => item.id === action.id)
        : undefined;
    const wave = g.wave;
    const result = g.dispatch(action, now);
    if (phase !== g.phase) {
      this.cancel();
      if (g.phase === "paused") {
        this.feedback.reset();
        this.stage.resetFlights();
        sound.stop();
      }
      if (g.ended) sound.play(g.phase === "won" ? "won" : "lost");
      this.repaint = true;
    }
    if (tick) {
      const left = Math.ceil(g.left / 1000);
      if (left !== seconds || phase !== g.phase) {
        if (left <= 10 && left > 0) sound.play("tick");
        this.update();
      }
      return;
    }
    if (!result.ok) {
      this.update(result.message);
      return;
    }
    if (
      picked ||
      result.cleared?.length ||
      ["pop", "undo", "revive"].includes(action.kind)
    ) {
      this.feedback.transition(
        g,
        old,
        result,
        now,
        (item) => this.stage.origin(this.board, item),
        picked,
        tap,
      );
      this.cancel();
      if (g.wave !== wave) this.board = this.deal();
      else {
        const physics = this.board.physics;
        for (const item of before)
          if (!g.board.includes(item)) physics.remove(item.id);
        physics.restore(g.board.filter((item) => !before.includes(item)));
        this.board.items = g.board;
      }
      this.stage.renderer.shadowMap.needsUpdate = true;
      if (this.haptic && (picked || result.cleared?.length))
        platform.buzz(!!result.cleared?.length);
    }
    if (picked) {
      if (this.style === "goose") sound.honk(picked.foodType);
      else sound.play("pick");
    } else if (action.kind === "shuffle") {
      this.board.physics.toss(g.seed);
      sound.play("shuffle");
    } else if (["magnet", "pop", "undo", "revive"].includes(action.kind))
      sound.play("tool");
    this.update();
  };
  private loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    const g = this.g;
    const dt = this.last ? Math.max(0, now - this.last) : 0;
    this.last = now;
    if (this.lost) return;
    if (g.phase !== "paused" && !g.ended) {
      this.send({ kind: "tick" });
      const world = this.board.physics;
      this.accumulator = Math.min(this.accumulator + dt / 1000, step * 3);
      while (this.accumulator + 1e-8 >= step) {
        world.tick();
        this.accumulator -= step;
      }
      if (world.ready && (g.phase === "dealing" || g.phase === "shuffling"))
        this.send({ kind: "ready" });
      if (g.level.hell && this.press && now - this.press.time >= 250)
        this.peek = true;
    } else {
      this.accumulator = 0;
      if (!this.repaint && !this.feedback.moving) return;
    }
    this.repaint = false;
    this.stage.begin(this.board, g, this.style, now, this.selected, this.peek);
    this.feedback.draw(now, this.style);
    if (!this.feedback.moving) this.stage.resetFlights();
    this.stage.render(
      now,
      !this.board.physics.sleeping || this.feedback.moving,
    );
  };
  destroy() {
    cancelAnimationFrame(this.frame);
    this.box.onpointerleave =
      this.box.onpointerdown =
      this.box.onpointermove =
      this.box.onpointerup =
      this.box.onlostpointercapture =
      this.box.onpointercancel =
        null;
    window.removeEventListener("blur", this.cancel);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.restored);
    if (!this.lost) this.stage.destroy();
    this.feedback.reset();
    games.delete(this.canvas);
  }
}

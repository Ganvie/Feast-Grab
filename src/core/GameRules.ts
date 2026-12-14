import { type Level } from "../data/levels";
import { generate } from "./LevelGenerator";
import { insert, magnetTarget } from "./DockManager";
import type { Action, Item, Phase, Result, Source, Tool } from "./types";
const reject = (message?: string) => ({ ok: false, message });
export function stars(left: number, limit: number, bonus: number) {
  const ratio = (left - bonus) / limit;
  return ratio >= 0.45 ? 3 : ratio >= 0.2 ? 2 : 1;
}
export class GameRules {
  phase: Phase = "dealing";
  private prior: Phase = "dealing";
  pending: Item[][];
  board: Item[];
  dock: Item[] = [];
  staging: Item[] = [];
  cleared: Item[] = [];
  tools: Record<Tool, number>;
  lastPick?: { item: Item; source: Source };
  wave = 1;
  left: number;
  elapsed = 0;
  bonus = 0;
  combo = 0;
  maxCombo = 0;
  score = 0;
  guide: boolean;
  readonly targets: number[];
  guided(item: Item) {
    return (
      this.guide &&
      this.targets.slice(this.groups * 3, this.groups * 3 + 3).includes(item.id)
    );
  }
  private lastClear = -Infinity;
  private clock = 0;
  constructor(readonly level: Level) {
    this.pending = generate(level);
    this.board = this.pending.shift()!;
    this.left = level.limit * 1000;
    this.guide = level.id === 1;
    this.targets = this.guide
      ? this.board
          .slice(-6)
          .reverse()
          .map((item) => item.id)
      : [];
    this.tools = level.hell
      ? { pop: 0, magnet: 0, shuffle: 1, undo: 1 }
      : {
          pop: 1,
          magnet: 1,
          shuffle: level.id < 7 ? 2 : 1,
          undo: level.id < 7 ? 2 : 1,
        };
  }
  private offset = 0;
  get seed() {
    return this.level.id * 100 + this.wave - 1 + this.offset;
  }
  get groups() {
    return this.cleared.length / 3;
  }
  get multiplier() {
    return [1, 1, 1.5, 2, 3][Math.min(4, this.combo)];
  }
  get canRevive() {
    return this.phase.startsWith("lost") && !this.level.hell && !this.bonus;
  }
  get rating() {
    return this.phase === "won"
      ? stars(this.left, this.level.limit * 1000, this.bonus)
      : 0;
  }
  get guideType() {
    return this.groups === 0 ? 0 : 1;
  }
  get ended() {
    return this.phase === "won" || this.phase.startsWith("lost");
  }
  private advance(now: number) {
    const dt = Math.max(0, now - this.clock);
    this.clock = Math.max(this.clock, now);
    if (this.phase !== "playing" || this.guide) return;
    this.elapsed += Math.min(dt, this.left);
    this.left = Math.max(0, this.left - dt);
    if (this.left === 0) this.phase = "lost_time";
  }
  private settle(cleared: Item[], index?: number) {
    if (cleared.length) {
      this.lastPick = undefined;
      this.cleared.push(...cleared);
      this.combo = this.elapsed - this.lastClear <= 3500 ? this.combo + 1 : 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.lastClear = this.elapsed;
      this.score += 100 * this.multiplier;
      if (this.level.hell)
        this.left = Math.min(
          this.level.limit * 1000,
          this.left + this.level.bonusSeconds * 1000,
        );
      if (this.groups >= 2) this.guide = false;
    }
    if (
      !this.board.length &&
      !this.pending.length &&
      !this.dock.length &&
      !this.staging.length
    )
      this.phase = "won";
    else if (this.dock.length >= 7) this.phase = "lost_full";
    else if (!this.board.length && this.pending.length) {
      this.board = this.pending.shift()!;
      this.wave++;
      this.offset = 0;
      this.phase = "dealing";
      this.lastPick = undefined;
    }
    return { ok: true, cleared, index };
  }
  dispatch(action: Action, now: number): Result {
    this.advance(now);
    const kind = action.kind,
      success = { ok: true };
    if (kind === "tick") return success;
    if (kind === "revive" && this.canRevive) {
      this.bonus = 30000;
      this.left += this.bonus;
      this.board.push(...this.dock.splice(0, 3));
      this.combo = 0;
      this.lastClear = -Infinity;
      this.lastPick = undefined;
      this.phase = "playing";
      return success;
    }
    if (this.ended) return reject();
    if (kind === "pause" && this.phase !== "paused") {
      this.prior = this.phase;
      this.phase = "paused";
      return success;
    }
    if (kind === "resume" && this.phase === "paused") {
      this.phase = this.prior;
      return success;
    }
    if (
      kind === "ready" &&
      (this.phase === "dealing" || this.phase === "shuffling")
    ) {
      this.phase = "playing";
      return success;
    }
    if (this.phase !== "playing") return reject();
    if (kind === "skip") {
      this.guide = false;
      return success;
    }
    if (action.kind === "pick") {
      const source = this[action.source],
        at = source.findIndex((b) => b.id === action.id);
      if (at < 0) return reject();
      const item = source[at];
      if (this.guide && !this.guided(item))
        return reject("先点绿圈里的美食，凑齐三个");
      source.splice(at, 1);
      this.lastPick = { item, source: action.source };
      const { index, cleared } = insert(this.dock, item);
      return this.settle(cleared, index);
    }
    if (
      !(
        kind === "pop" ||
        kind === "undo" ||
        kind === "magnet" ||
        kind === "shuffle"
      ) ||
      !this.tools[kind]
    )
      return reject("本局次数已用完");
    let cleared: Item[] = [];
    switch (kind) {
      case "pop": {
        const n = Math.min(this.dock.length, 3 - this.staging.length);
        if (!n)
          return reject(this.dock.length ? "备菜盘已满" : "暂存槽还是空的");
        this.staging.push(...this.dock.splice(0, n));
        break;
      }
      case "undo": {
        if (!this.lastPick) return reject("只能撤回上一次未消除的拾取");
        const { item, source } = this.lastPick;
        this.dock.splice(this.dock.indexOf(item), 1);
        if (source === "board") this.board.push(item);
        else this.staging.push(item);
        break;
      }
      case "magnet": {
        cleared = magnetTarget(this.dock, this.board);
        if (!cleared.length) return reject("当前盘中食材不足");
        this.board = this.board.filter((b) => !cleared.includes(b));
        this.dock = this.dock.filter((b) => !cleared.includes(b));
        break;
      }
      case "shuffle":
        if (this.board.length < 2) return reject("至少需要两件食材");
        this.offset += 73 * this.tools.shuffle;
        this.board.reverse();
        this.phase = "shuffling";
        break;
    }
    this.tools[kind]--;
    this.lastPick = undefined;
    this.guide = false;
    return this.settle(cleared);
  }
}

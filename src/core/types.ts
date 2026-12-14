export interface Point {
  x: number;
  y: number;
}
export interface Pose extends Point {
  layer: number;
  angle: number;
  slot: number;
}
export interface Item extends Pose {
  id: number;
  foodType: number;
}
export type Phase =
  | "dealing"
  | "playing"
  | "shuffling"
  | "paused"
  | "lost_full"
  | "lost_time"
  | "won";
export type Tool = "pop" | "magnet" | "shuffle" | "undo";
export type Source = "board" | "staging";
export type Action =
  | { kind: "pick"; id: number; source: Source }
  | { kind: Tool | "revive" | "ready" | "pause" | "resume" | "tick" | "skip" };
export type Result = {
  ok: boolean;
  message?: string;
  cleared?: Item[];
  index?: number;
};

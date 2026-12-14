import { useEffect, useRef, useState, useReducer } from "react";
import {
  Pause,
  Timer,
  Undo2,
  Magnet,
  Shuffle,
  Inbox as Tray,
} from "lucide-react";
import { GameEngine } from "../engine/GameEngine";
import { GameRules } from "../core/GameRules";
import type { Tool } from "../core/types";
import { hellBonusSeconds, type Level } from "../data/levels";
import { foodURL } from "../engine/FoodSprites";
import { watchShake } from "../platform/platform";
import { PauseModal } from "./PauseModal";
import type { FoodPickerProps } from "./ThemePicker";
import { ResultModal } from "./ResultModal";
import { foods } from "../data/foods";
import s from "./ui.module.css";
const tools = [
  ["pop", "移出", Tray],
  ["magnet", "凑齐", Magnet],
  ["shuffle", "颠勺", Shuffle],
  ["undo", "撤回", Undo2],
] as const;
export type Navigation = { back: () => void; hide: () => void };
interface Props extends FoodPickerProps {
  level: Level;
  preview: boolean;
  retry: () => void;
  leave: () => void;
  next: () => void;
  save: (g: GameRules) => void;
  shake: boolean;
  haptic: boolean;
  navigation: { current: Navigation };
}
export function GameScreen({
  foodStyle,
  selectFood,
  level,
  preview,
  retry,
  leave,
  next,
  save,
  shake,
  haptic,
  navigation,
}: Props) {
  const [g] = useState(() => new GameRules(level));
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<GameEngine>();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [message, setMessage] = useState("");
  const [showResult, setShowResult] = useState(false);
  // Let the final flight finish and consume the synthetic click on the canvas.
  useEffect(() => {
    if (!g.ended) {
      setShowResult(false);
      return;
    }
    const id = setTimeout(() => setShowResult(true), 360);
    return () => clearTimeout(id);
  }, [g.phase]);
  const notify = useRef(save);
  notify.current = save;
  useEffect(() => {
    let saved = 0,
      finalized = false,
      timer = 0;
    const game = new GameEngine(
      canvas.current!,
      g,
      haptic,
      foodStyle,
      (msg) => {
        if (msg) {
          setMessage(msg);
          clearTimeout(timer);
          timer = window.setTimeout(() => setMessage(""), 1400);
        }
        if (!g.ended) finalized = false;
        if ((g.ended && !finalized) || (!level.hell && saved !== g.groups)) {
          saved = g.groups;
          finalized = g.ended;
          notify.current(g);
        }
        refresh();
      },
    );
    engine.current = game;
    navigation.current = {
      back: () =>
        g.ended
          ? leave()
          : game.send({ kind: g.phase === "paused" ? "resume" : "pause" }),
      hide: () => game.send({ kind: "pause" }),
    };
    return () => {
      clearTimeout(timer);
      game.destroy();
    };
  }, [g]);
  useEffect(() => engine.current?.setFoodStyle(foodStyle), [foodStyle]);
  useEffect(() => {
    if (shake && g.phase === "playing" && g.tools.shuffle)
      return watchShake(() => engine.current?.send({ kind: "shuffle" }));
  }, [shake, g.phase, g.tools.shuffle]);
  const act = (kind: Tool | "pause" | "resume" | "revive" | "skip") =>
    engine.current?.send({ kind });
  const secs = Math.ceil(g.left / 1000),
    total = level.waves.reduce((a, b) => a + b) / 3;
  const hint =
    message ||
    (g.phase === "shuffling"
      ? "热锅颠勺…"
      : g.phase === "dealing"
        ? "第 " + g.wave + " 波 · 上菜啦！"
        : !g.board.length
          ? "点回备菜盘的美食"
          : g.guide
            ? "点绿圈里的" + foods[g.guideType][0] + "，凑齐三个！"
            : g.dock.length === 6
              ? "只剩一格，下一件必须消除！"
              : level.hell
                ? `三消 +${hellBonusSeconds} 秒 · 长按透视 · 无复活`
                : level.id === 15 && g.wave === level.waves.length
                  ? "压轴彩蛋 · 找出脆皮烧鹅！"
                  : "点击露出的美食，三个相同自动消除");
  return (
    <section className={s.game + " " + (level.hell ? s.hell : "")}>
      <header>
        <button aria-label="暂停" onClick={() => act("pause")}>
          <Pause fill="currentColor" size={20} />
        </button>
        <div>
          <small>
            {preview ? "预览 · " : ""}
            {level.hell ? "🔥 地狱模式" : "第 " + level.id + " 关"}　{g.wave}/
            {level.waves.length} 波
          </small>
          <h2>{level.name}</h2>
        </div>
        <b className={secs <= 10 ? s.urgent : ""}>
          <Timer size={19} />
          {secs}s
        </b>
      </header>
      <div className={s.meter}>
        <div>
          <i style={{ width: (g.groups / total) * 100 + "%" }} />
        </div>
        <span>
          {g.groups}/{total} 组
        </span>
        <b>{g.score} 分</b>
      </div>
      <div className={s.hint}>
        {hint}
        {g.guide && <button onClick={() => act("skip")}>跳过</button>}
      </div>
      <div className={s.table}>
        <div>
          <canvas
            aria-label="美食盘"
            ref={canvas}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>
      </div>
      <div className={s.stage + " " + (!g.board.length ? s.attention : "")}>
        备菜盘
        {Array.from({ length: 3 }, (_, i) => {
          const p = g.staging[i];
          return (
            <button
              disabled={!p}
              data-stage={p?.id}
              key={i}
              onClick={() =>
                engine.current?.send({
                  kind: "pick",
                  source: "staging",
                  id: p.id,
                })
              }
            >
              {p && (
                <img
                  src={foodURL(p.foodType, foodStyle)}
                  alt={foods[p.foodType][0]}
                />
              )}
            </button>
          );
        })}
      </div>
      <div
        aria-label="七格暂存槽"
        className={s.dock + " " + (g.dock.length === 6 ? s.attention : "")}
      >
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} data-slot={i}>
            {g.dock[i] && (
              <img
                alt={foods[g.dock[i].foodType][0]}
                src={foodURL(g.dock[i].foodType, foodStyle)}
              />
            )}
          </div>
        ))}
      </div>
      <div className={s.tools}>
        {tools.map(([kind, name, Icon]) => (
          <button
            key={kind}
            disabled={
              !g.tools[kind] ||
              g.phase !== "playing" ||
              (kind === "pop" && (!g.dock.length || g.staging.length === 3)) ||
              (kind === "shuffle" && g.board.length < 2) ||
              (kind === "undo" && !g.lastPick)
            }
            onClick={() => act(kind)}
          >
            <Icon size={25} strokeWidth={2.6} />
            {name}
            <b>{g.tools[kind]}</b>
          </button>
        ))}
      </div>
      {g.phase === "paused" && (
        <PauseModal
          foodStyle={foodStyle}
          selectFood={selectFood}
          resume={() => act("resume")}
          retry={retry}
          leave={leave}
        />
      )}
      {g.ended && showResult && (
        <ResultModal
          g={g}
          preview={preview}
          retry={retry}
          leave={leave}
          next={next}
          revive={() => act("revive")}
        />
      )}
    </section>
  );
}

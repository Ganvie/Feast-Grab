import { createRoot } from "react-dom/client";
import { useLayoutEffect, useRef, useState } from "react";
import {
  AudioLines,
  Volume2,
  VolumeX,
  Rotate3D,
  RotateCcw,
  Maximize2,
  Minimize2,
  Orbit,
  Hand,
  PartyPopper,
  Sparkles,
  Wind,
  Feather,
  ScanEye,
  Grid2x2,
  GalleryHorizontal,
} from "lucide-react";
import { sound } from "../engine/SoundManager";
import { styles, dishes } from "./sculpt";
import {
  angle,
  hero,
  ids,
  modelFor,
  studio,
  previewSize,
  type Controls,
} from "./studio";
import "./showcase.css";

const names = [
  "Clay Chubby",
  "PopMart Glossy",
  "Gourmet Chibi",
  "Stylized Toon-3D",
  "Classic Sleek Goose",
];
const letters = "ABCDE";
const actions = ["待机呼吸", "金色外发光", "扇翼踢脚", "嘎！", "三消欢呼"];
const views = ["45° 英雄视角", "盘面俯视", "7 格槽"];
const params = new URLSearchParams(location.search);
const requested = params.get("style") || "-";
const sheet = requested.length === 1 ? letters.indexOf(requested) : -1;
const report = sheet >= 0 || params.has("compare");
const controls: Controls = {
  yaw: hero,
  pitch: angle,
  zoom: 1,
  spin: false,
  view: 0,
  action: 0,
  start: 0,
};
const reset = () =>
  Object.assign(controls, {
    yaw: hero,
    pitch: controls.view === 1 ? Math.PI * 0.49 : angle,
    zoom: 1,
  });
const zoom = (n: number) => {
  controls.zoom = Math.min(3, Math.max(0.58, n));
};
const pointers = new Map<number, [number, number]>();
function distance() {
  const [[x, y], [a, b]] = [...pointers.values()];
  return Math.hypot(x - a, y - b);
}
let moved = false,
  startX = 0,
  startY = 0;

function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof studio>>();
  const timer = useRef<number>();
  const [error, setError] = useState("");
  const [food, choose] = useState(
    Math.max(0, Math.min(3, Number(params.get("compare")) || 0)) | 0,
  );
  const [focus, select] = useState(-1);
  const [spin, turn] = useState(false);
  const [action, act] = useState(0);
  const [view, setView] = useState(0);
  const [muted, mute] = useState(false);
  const [size, resize] = useState(0);
  const cells = Array.from(
    { length: sheet >= 0 ? 8 : focus >= 0 ? 1 : styles.length },
    (_, i) => {
      const style = sheet >= 0 ? sheet : focus >= 0 ? focus : i;
      const dish = sheet >= 0 ? i % 4 : food;
      return {
        style,
        food: dish,
        model: modelFor(style, dish),
        top: sheet >= 0 && i >= 4,
      };
    },
  );
  function setFocus(i: number) {
    select(i);
    controls.view = 0;
    setView(0);
    reset();
  }
  function perform(i: number) {
    clearTimeout(timer.current);
    controls.action = i;
    act(i);
    controls.start = performance.now();
    if (i === 3 || i === 4) {
      sound.unlock();
      sound.honk(ids[food], i === 4 ? 3 : 0);
    }
    if (i >= 2)
      timer.current = window.setTimeout(() => perform(0), i === 3 ? 570 : 1450);
  }
  useLayoutEffect(() => {
    const stage = canvas.current!;
    scene.current = studio(stage, controls, report, setError);
    const parent = stage.parentElement!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(controls.zoom * Math.exp(-0.0013 * e.deltaY));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocus(-1);
    };
    const update = () => resize((n) => n + 1);
    parent.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("resize", update);
    return () => {
      scene.current?.dispose();
      clearTimeout(timer.current);
      parent.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", update);
    };
  }, []);
  useLayoutEffect(() => {
    scene.current?.show(cells);
  }, [food, focus, view, size]);
  return (
    <main
      className={[
        report ? "report" : "",
        sheet >= 0 ? "sheet" : "",
        focus >= 0 ? "solo" : "",
      ].join(" ")}
    >
      <header>
        <div className="brand">
          <span className="logo">
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path
                fill="white"
                d="M8 29c3-9 16-1 14-11C19 5 36 6 36 16c-1 6-7 5-5 10 5 14-18 16-23 3Z"
              />
              <circle cx="31" cy="14" r="1.7" fill="#382627" />
              <path d="M35 15q14 4 0 5Z" fill="#ffdc64" />
              <path
                d="M12 25q12 7 14 0"
                fill="none"
                stroke="#ffad84"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <small>FEAST GRAB　/　3D STUDIO</small>
            <h1>
              {report
                ? sheet >= 0
                  ? letters[sheet] + "　" + styles[sheet]
                  : dishes[food]
                : "美食大鹅"}
            </h1>
          </div>
        </div>
        {report ? (
          <strong>
            {sheet >= 0
              ? "上排  45° 英雄视角　 /　 下排  盘面俯视"
              : "五款风格对照　 /　 45° 英雄视角"}
          </strong>
        ) : (
          <>
            <nav aria-label="食材">
              {dishes.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={i === food}
                  onClick={() => {
                    choose(i);
                    perform(0);
                  }}
                >
                  {name.replace("大鹅", "")}
                </button>
              ))}
            </nav>
            <button
              aria-label={muted ? "取消静音" : "静音"}
              className="mute"
              aria-pressed={muted}
              onClick={() => {
                sound.enabled = muted;
                if (!muted) sound.stop();
                mute(!muted);
              }}
            >
              {muted ? <VolumeX /> : <Volume2 />}
              {muted ? "已静音" : "声音开"}
            </button>
          </>
        )}
      </header>
      {!report && (
        <section className="bar">
          <div className="group">
            {views.map((label, i) => {
              const Icon = [ScanEye, Grid2x2, GalleryHorizontal][i];
              return (
                <button
                  key={label}
                  aria-pressed={i === view}
                  onClick={() => {
                    controls.view = i;
                    setView(i);
                    reset();
                  }}
                >
                  <Icon />
                  {label}
                </button>
              );
            })}
          </div>
          <div className="group">
            <button
              aria-pressed={spin}
              onClick={() => {
                controls.spin = !spin;
                turn(!spin);
              }}
            >
              <Rotate3D />
              转台
            </button>
            <button
              onClick={() => {
                reset();
                controls.spin = false;
                turn(false);
              }}
            >
              <RotateCcw />
              重置
            </button>
          </div>
        </section>
      )}
      <div className="gallery">
        <canvas
          className={action === 1 ? "glow" : ""}
          ref={canvas}
          aria-hidden="true"
        />
        {cells.map(({ model, style, food: kind, top }, i) => (
          <button
            className={"card style" + style}
            key={i}
            aria-label={focus >= 0 ? "返回五款对比" : "放大 " + styles[style]}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              pointers.set(e.pointerId, [e.clientX, e.clientY]);
              startX = e.clientX;
              startY = e.clientY;
              moved = pointers.size > 1;
            }}
            onPointerMove={(e) => {
              const last = pointers.get(e.pointerId);
              if (!last) return;
              const before = pointers.size === 2 ? distance() : 0;
              pointers.set(e.pointerId, [e.clientX, e.clientY]);
              if (Math.hypot(e.clientX - startX, e.clientY - startY) > 5)
                moved = true;
              if (before > 0) zoom((controls.zoom * distance()) / before);
              else if (moved) {
                controls.yaw += (e.clientX - last[0]) * 0.014;
                controls.pitch = Math.min(
                  Math.PI * 0.497,
                  Math.max(
                    -0.18,
                    controls.pitch + (e.clientY - last[1]) * 0.01,
                  ),
                );
              }
            }}
            onLostPointerCapture={(e) => pointers.delete(e.pointerId)}
            onPointerUp={(e) => pointers.delete(e.pointerId)}
            onPointerCancel={(e) => {
              moved = true;
              pointers.delete(e.pointerId);
            }}
            onClick={(e) => {
              if (!report && (!moved || !e.detail))
                setFocus(focus >= 0 ? -1 : style);
            }}
          >
            <div className="label">
              <b>{sheet >= 0 ? kind + 1 : letters[style]}</b>
              <div>
                <h2>{sheet >= 0 ? dishes[kind] : styles[style]}</h2>
                <small>
                  {sheet >= 0 ? (top ? "TOP VIEW" : "HERO VIEW") : names[style]}
                </small>
              </div>
              {!report && (focus >= 0 ? <Minimize2 /> : <Maximize2 />)}
            </div>
            <div className="window">
              {view > 0 && (
                <i
                  style={{
                    width: previewSize(view, food),
                    borderRadius: view === 1 ? "50%" : "9px",
                  }}
                />
              )}
            </div>
            <div
              className="metrics"
              title="单体基础网格，不含阴影与金边附加绘制"
            >
              {view > 0 && (
                <>
                  <span>{Math.round(previewSize(view, kind))} px</span>
                  <em />
                </>
              )}
              <span>{model.triangles.toLocaleString("en-US")} 三角</span>
              <em /> <span>{model.batches} 材质批次</span>
            </div>
          </button>
        ))}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </div>
      {!report && (
        <>
          <section className="actions" aria-label="动作演示">
            {actions.map((label, i) => {
              const Icon = [Wind, Sparkles, Feather, AudioLines, PartyPopper][
                i
              ];
              return (
                <button
                  key={label}
                  aria-pressed={action === i}
                  onClick={() => perform(i)}
                >
                  <Icon />
                  {label}
                </button>
              );
            })}
          </section>
          <footer>
            <Orbit /> 拖动旋转　·　双指或滚轮缩放　
            <Hand /> {focus >= 0 ? "点击返回对比" : "点击单款放大"}
          </footer>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

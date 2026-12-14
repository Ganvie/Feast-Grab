import { Flame, Minus, Plus, X } from "lucide-react";
import {
  makeHellLevel,
  groupsOf,
  recordKey,
  maxLayers,
  minHellLayers,
} from "../data/levels";
import type { Save } from "../storage/saveStore";
import s from "./ui.module.css";

export function HellPicker({
  value,
  records,
  change,
  play,
  close,
}: {
  value: number;
  records: Save["hellRecords"];
  change: (n: number) => void;
  play: () => void;
  close: () => void;
}) {
  const hell = makeHellLevel(value),
    hellGroups = groupsOf(hell),
    stats = records[recordKey(value)];
  const density =
    value === 0
      ? "无堆叠"
      : value <= 10
        ? "轻度压叠"
        : value < 30
          ? "密集压叠"
          : value < 100
            ? "重度压叠"
            : "百层炼狱";
  return (
    <div className={s.overlay}>
      <article
        role="dialog"
        aria-modal="true"
        aria-label="地狱模式 · 堆叠层数设定"
        className={s.hellPicker}
      >
        <header>
          <Flame fill="#ff641e" color="#ffd260" />
          <h2>地狱模式</h2>
          <button onClick={close} aria-label="关闭">
            <X size={20} />
          </button>
        </header>
        <div className={s.layerPreview}>
          <span>分波投放层数</span>
          <strong>
            {value}
            <small> 层</small>
          </strong>
          <b>{density}</b>
        </div>
        <div className={s.layerSlider}>
          <button
            disabled={value === minHellLayers}
            aria-label="减少一层"
            onClick={() => change(value - 1)}
          >
            <Minus size={19} />
          </button>
          <input
            type="range"
            min={minHellLayers}
            max={maxLayers}
            step={1}
            value={value}
            aria-label="堆叠层数"
            onChange={(e) => change(e.target.valueAsNumber)}
          />
          <button
            disabled={value === maxLayers}
            aria-label="增加一层"
            onClick={() => change(value + 1)}
          >
            <Plus size={19} />
          </button>
        </div>
        <div className={s.presets}>
          {[0, 10, 30, 60, 100].map((n) => (
            <button
              key={n}
              aria-pressed={value === n}
              onClick={() => change(n)}
            >
              {n}
              <small>
                {n === 0
                  ? "平铺"
                  : n === 10
                    ? "默认"
                    : n === 100
                      ? "炼狱"
                      : "层"}
              </small>
            </button>
          ))}
        </div>
        <p>
          {hell.limit} 秒 · {hell.waves.length} 波 · {hellGroups * 3} 件 /{" "}
          {hellGroups} 组<br />
          三消 +{hell.bonusSeconds} 秒 · {value ? "长按透视" : "纯平铺"} ·
          无复活
          <br />
          实际堆高随碰撞变化
          <br />
          {stats
            ? `本档最佳 ${stats.groups} 组 · ${stats.combo} 连击 · ${stats.wins} 胜${stats.wins ? " · " + (stats.fastest / 1000).toFixed(1) + " 秒" : ""}`
            : "本档暂无战绩"}
        </p>
        <button onClick={play}>
          <Flame size={20} fill="currentColor" />
          立即开战
        </button>
      </article>
    </div>
  );
}

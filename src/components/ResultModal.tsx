import { Star } from "lucide-react";
import type { GameRules } from "../core/GameRules";
import s from "./ui.module.css";
export function ResultModal({
  g,
  preview,
  revive,
  retry,
  leave,
  next,
}: {
  g: GameRules;
  preview: boolean;
  revive: () => void;
  retry: () => void;
  leave: () => void;
  next: () => void;
}) {
  const win = g.phase === "won",
    hell = g.level.hell;
  return (
    <div className={s.overlay}>
      <article>
        <h2>
          {win
            ? hell
              ? "🔥 地狱厨神"
              : g.level.id === 15
                ? "满汉全席达成！"
                : "开饭啦！"
            : g.phase === "lost_full"
              ? "暂存槽满了"
              : "时间到啦"}
        </h2>
        {win &&
          !hell &&
          [1, 2, 3].map((n) => (
            <Star
              size={46}
              fill={g.rating >= n ? "var(--star)" : "var(--empty-star)"}
              key={n}
            />
          ))}
        <p>
          {g.groups}/{g.level.waves.reduce((a, b) => a + b) / 3} 组 · {g.score}{" "}
          分 · 最高 {g.maxCombo} 连击
        </p>
        <p>
          有效用时 {(g.elapsed / 1000).toFixed(1)} 秒
          {preview ? " · 预览不存档" : ""}
        </p>
        {(g.canRevive || g.bonus > 0) && (
          <p>复活将槽左最多 3 件退回盘中，续时不计入星级。</p>
        )}
        {!win && hell && <p>地狱模式无法复活</p>}
        {g.canRevive && (
          <button className={s.primary} onClick={revive}>
            复活一次　+30 秒
          </button>
        )}
        {win && g.level.id < 15 && (
          <button className={s.primary} onClick={next}>
            下一关
          </button>
        )}
        <button onClick={retry}>再来一局</button>
        <button onClick={leave}>{hell ? "回到首页" : "返回地图"}</button>
      </article>
    </div>
  );
}

import { LockKeyhole, X } from "lucide-react";
import { foods } from "../data/foods";
import { foodURL } from "../engine3d/icons";
import { motionPermission } from "../platform/platform";
import type { Save } from "../storage/saveStore";
import type { Dispatch, SetStateAction } from "react";
import { ThemePicker } from "./ThemePicker";
import s from "./ui.module.css";
export function CollectionModal({
  save,
  close,
}: {
  save: Save;
  close: () => void;
}) {
  return (
    <div className={s.overlay}>
      <article>
        <header>
          <h2>美食图鉴　{save.collection.length}/22</h2>
          <button onClick={close} aria-label="关闭">
            <X />
          </button>
        </header>
        <p>
          {save.collection.length === 22
            ? "🏅 满汉全席 · 全图鉴达成"
            : "在普通闯关中消除一组，点亮对应美食"}
        </p>
        <div className={s.album}>
          {foods.map(([name], i) => {
            const known = save.collection.includes(i);
            return (
              <div key={name}>
                {known ? (
                  <img alt="" src={foodURL(i, save.foodStyle)} />
                ) : (
                  <LockKeyhole />
                )}
                {known ? name : "未发现"}
              </div>
            );
          })}
        </div>
      </article>
    </div>
  );
}
export function SettingsModal({
  save,
  change,
  close,
}: {
  save: Save;
  change: Dispatch<SetStateAction<Save>>;
  close: () => void;
}) {
  return (
    <div className={s.overlay}>
      <article>
        <header>
          <h2>游戏设置</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        <ThemePicker
          foodStyle={save.foodStyle}
          selectFood={(foodStyle) => change((old) => ({ ...old, foodStyle }))}
          value={save.theme}
          select={(theme) => change((old) => ({ ...old, theme }))}
        />
        {(["sound", "haptic", "shake"] as const).map((k, i) => (
          <label className={s.setting} key={k}>
            {["游戏音效", "震动反馈", "摇一摇颠勺"][i]}
            <input
              type="checkbox"
              checked={save[k]}
              onChange={async (e) => {
                const checked = e.target.checked;
                if (k === "shake" && checked && !(await motionPermission())) {
                  window.alert("当前设备无法使用摇一摇，仍可点击颠勺");
                  return;
                }
                change((old) => ({ ...old, [k]: checked }));
              }}
            />
          </label>
        ))}
        <p>左右摇动手机将消耗一次颠勺。震动与摇动需设备支持。</p>
        <h3>🔥 地狱战绩</h3>
        {save.hell.wins > 0 && <p>最高通关层数　{save.bestHellLayers} 层</p>}
        <p>
          历档最佳 {save.hell.groups} 组 · 最高 {save.hell.combo} 连击
        </p>
        <p>
          通关 {save.hell.wins} 次 · 最快{" "}
          {save.hell.wins
            ? (save.hell.fastest / 1000).toFixed(1) + " 秒"
            : "暂无"}
        </p>
      </article>
    </div>
  );
}

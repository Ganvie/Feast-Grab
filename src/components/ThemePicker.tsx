import { Check, ChefHat, Flower2, Zap, Amphora, X } from "lucide-react";
import { themes, type UiTheme } from "../data/themes";
import type { FoodStyle } from "../data/foods";
import s from "./ui.module.css";

const icons = {
  cozy: ChefHat,
  sakura: Flower2,
  cyber: Zap,
  porcelain: Amphora,
};
export type FoodPickerProps = {
  foodStyle: FoodStyle;
  selectFood: (style: FoodStyle) => void;
};

export function FoodPicker({ foodStyle, selectFood }: FoodPickerProps) {
  return (
    <div className={s.foodPicker} role="group" aria-label="美食画风">
      <h3>美食画风</h3>
      {(["model3d", "cartoon"] as const).map((id) => (
        <button
          key={id}
          aria-pressed={id === foodStyle}
          onClick={() => selectFood(id)}
        >
          <span aria-hidden="true">{id === "model3d" ? "🧊" : "😊"}</span>
          {id === "model3d" ? "3D 立体建模" : "Q 版卡通"}
        </button>
      ))}
    </div>
  );
}

type Props = FoodPickerProps & {
  value: UiTheme;
  select: (theme: UiTheme) => void;
};

export function ThemePicker({ value, select, ...foodPicker }: Props) {
  return (
    <>
      <div className={s.picker} role="group" aria-label="界面主题">
        {themes.map(({ id, name }) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              data-theme={id}
              aria-pressed={value === id}
              onClick={() => select(id)}
            >
              <Icon size={19} />
              {name}
              {value === id && <Check size={17} strokeWidth={3} />}
            </button>
          );
        })}
      </div>
      <FoodPicker {...foodPicker} />
    </>
  );
}

export function ThemeModal({
  close,
  ...picker
}: Props & { close: () => void }) {
  return (
    <div className={s.overlay}>
      <article role="dialog" aria-modal="true" aria-label="选择主题">
        <header>
          <h2>选择主题</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        <ThemePicker {...picker} />
      </article>
    </div>
  );
}

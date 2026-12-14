import s from "./ui.module.css";
import { FoodPicker, type FoodPickerProps } from "./ThemePicker";
export function PauseModal({
  resume,
  retry,
  leave,
  ...picker
}: FoodPickerProps & {
  resume: () => void;
  retry: () => void;
  leave: () => void;
}) {
  return (
    <div className={s.overlay}>
      <article>
        <h2>休息一下</h2>
        <p>点露出的美食，三个相同自动消除。七格装满就会失败。</p>
        <FoodPicker {...picker} />
        <button className={s.primary} onClick={resume}>
          继续游戏
        </button>
        <button onClick={retry}>重新开始</button>
        <button onClick={leave}>退出本局</button>
      </article>
    </div>
  );
}

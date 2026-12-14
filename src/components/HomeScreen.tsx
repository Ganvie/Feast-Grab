import {
  BookOpen,
  Palette,
  Settings,
  Flame,
  Play,
  ChevronRight,
  Star,
} from "lucide-react";
import { groupsOf, makeHellLevel, recordKey } from "../data/levels";
import { Mascot } from "./Mascot";
import type { Save } from "../storage/saveStore";
import s from "./ui.module.css";
export function HomeScreen({
  save,
  map,
  hell,
  open,
}: {
  save: Save;
  map: () => void;
  hell: () => void;
  open: (modal: "settings" | "collection" | "theme") => void;
}) {
  return (
    <section className={s.home}>
      <div className={s.awning} />
      <header>
        <button onClick={() => open("collection")}>
          <BookOpen size={20} /> 美食图鉴
        </button>
        <button onClick={() => open("theme")} className={s.themeButton}>
          <Palette size={20} /> 主题
        </button>
        <button aria-label="设置" onClick={() => open("settings")}>
          <Settings />
        </button>
      </header>
      <div className={s.title}>
        <h1>
          抓大餐<span>！</span>
        </h1>
        <b>✦　FEAST GRAB　✦</b>
      </div>
      <div className={s.hero}>
        <Mascot foodStyle={save.foodStyle} />
      </div>
      <div className={s.choices}>
        <button className={s.primary} onClick={map}>
          <Play fill="currentColor" />
          开始闯关
          <ChevronRight />
        </button>
        <button className={s.inferno} onClick={hell}>
          <Flame fill="#ff742e" color="#ffcd54" />
          地狱模式
          <ChevronRight />
        </button>
      </div>
      <footer>
        <Star size={18} fill="#ffbf29" /> {save.stars.reduce((a, b) => a + b)} /
        45 <i /> <Flame size={18} fill="#ee5935" /> 地狱 {save.hellLayers} 层　
        {save.hellRecords[recordKey(save.hellLayers)]?.groups ?? 0} /{" "}
        {groupsOf(makeHellLevel(save.hellLayers))}
      </footer>
    </section>
  );
}

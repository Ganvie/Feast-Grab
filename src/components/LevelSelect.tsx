import { ChevronLeft, LockKeyhole, Star } from "lucide-react";
import { levels, chapters, type Level } from "../data/levels";
import { foodURL } from "../engine/FoodSprites";
import type { Save } from "../storage/saveStore";
import s from "./ui.module.css";
export function LevelSelect({
  save,
  preview,
  setPreview,
  play,
  home,
}: {
  save: Save;
  preview: boolean;
  setPreview: (v: boolean) => void;
  play: (l: Level) => void;
  home: () => void;
}) {
  return (
    <section className={s.map}>
      <header>
        <button onClick={home} aria-label="首页">
          <ChevronLeft />
        </button>
        <h2>美食之旅</h2>
        <b>
          <Star fill="#ffc132" size={19} />
          {save.stars.reduce((a, b) => a + b)}
        </b>
      </header>
      <label className={s.preview}>
        <input
          type="checkbox"
          checked={preview}
          onChange={(e) => setPreview(e.target.checked)}
        />
        预览解锁全关{" "}
        <small>{preview ? "试玩不记入进度" : "共 5 章 · 15 关"}</small>
      </label>
      <div className={s.route}>
        {chapters.slice(0, 5).map((name, i) => (
          <article key={name}>
            <h3>
              <img src={foodURL([0, 11, 12, 16, 21][i], save.foodStyle)} />第{" "}
              {i + 1} 章　{name}
            </h3>
            <div>
              {levels.slice(i * 3, i * 3 + 3).map((l) => {
                const locked = !preview && l.id > 1 && !save.stars[l.id - 2];
                return (
                  <button key={l.id} disabled={locked} onClick={() => play(l)}>
                    <b>{locked ? <LockKeyhole size={18} /> : l.id}</b>
                    {l.name}
                    <span>
                      {[1, 2, 3].map((n) => (
                        <Star
                          size={15}
                          key={n}
                          fill={
                            save.stars[l.id - 1] >= n
                              ? "var(--star)"
                              : "var(--empty-star)"
                          }
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

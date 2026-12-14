import { GameRules } from "./GameRules";
import { hit, target } from "./geometry";
import type { Level } from "../data/levels";
export function verify(level: Level, check?: (rules: GameRules) => void) {
  const rules = new GameRules(level);
  let now = 0,
    peak = 0;
  const path = [];
  // Normal late levels demand about one pick per second. Hell has its own refill clock.
  const interval = level.hell
    ? 1100
    : [1400, 1300, 1100, 1050, 950][level.theme];
  for (const count of level.waves) {
    rules.dispatch({ kind: "ready" }, (now += 800));
    check?.(rules);
    for (let i = 0; i < count; i++) {
      const item = rules.board[rules.board.length - 1];
      const point = target(item);
      const picked = hit(rules.board, point);
      const result = rules.dispatch(
        { kind: "pick", source: "board", id: picked?.id ?? -1 },
        (now += interval),
      );
      if (!result.ok || picked !== item || rules.dock.length > 6)
        throw Error([level.id, rules.wave, i, rules.phase].join("/"));
      path.push({ ...point, id: item.id });
      peak = Math.max(peak, rules.dock.length);
      check?.(rules);
    }
  }
  if (rules.phase !== "won") throw Error(level.name);
  return { path, peak, rules };
}

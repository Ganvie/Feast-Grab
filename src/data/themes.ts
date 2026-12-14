export const themes = [
  { id: "cozy", name: "暖心食肆" },
  { id: "sakura", name: "樱花茶寮" },
  { id: "cyber", name: "赛博夜市" },
  { id: "porcelain", name: "国风青花" },
] as const;

export type UiTheme = (typeof themes)[number]["id"];

export function readTheme(value: unknown): UiTheme {
  return themes.find(({ id }) => id === value)?.id ?? "cozy";
}

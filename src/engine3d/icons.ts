import type { FoodStyle } from "../data/foods";
export const foodURL = (type: number, style: FoodStyle) =>
  import.meta.env.BASE_URL + "icons/v2/" + style + "-" + type + ".png";

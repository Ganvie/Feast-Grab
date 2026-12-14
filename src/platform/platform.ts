import { Capacitor } from "@capacitor/core";
import { capacitorAdapter } from "./capacitorAdapter";
import { webAdapter } from "./webAdapter";
export const platform = Capacitor.isNativePlatform()
  ? capacitorAdapter
  : webAdapter;
export async function motionPermission() {
  const api = window.DeviceMotionEvent as typeof DeviceMotionEvent & {
    requestPermission?: () => Promise<string>;
  };
  try {
    return (
      !!api &&
      (!api.requestPermission || (await api.requestPermission()) === "granted")
    );
  } catch {
    return false;
  }
}
export function watchShake(shuffle: () => void) {
  let last = -Infinity,
    peak = 0,
    cooldown = 0;
  const handler = (e: DeviceMotionEvent) => {
    const x = e.acceleration?.x ?? e.accelerationIncludingGravity?.x ?? 0;
    const t = performance.now();
    if (t < cooldown || Math.abs(x) < 13) return;
    if (t - last <= 400 && x * peak < 0) {
      cooldown = t + 2000;
      shuffle();
    }
    last = t;
    peak = x;
  };
  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}

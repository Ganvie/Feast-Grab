import { App } from "@capacitor/app";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { Preferences } from "@capacitor/preferences";
import { StatusBar, Style } from "@capacitor/status-bar";
export const capacitorAdapter = {
  read: async (key: string) => (await Preferences.get({ key })).value,
  write: (key: string, value: string) => Preferences.set({ key, value }),
  buzz: (strong: boolean) =>
    void Haptics.impact({
      style: strong ? ImpactStyle.Medium : ImpactStyle.Light,
    }).catch(() => {}),
  statusBar: (darkBackground: boolean) =>
    void StatusBar.setStyle({
      style: darkBackground ? Style.Dark : Style.Light,
    }).catch(() => {}),
  connect: (back: () => void, hide: () => void) => {
    const events = [
      App.addListener("backButton", back),
      App.addListener("appStateChange", ({ isActive }) => {
        if (!isActive) hide();
      }),
    ];
    return () => events.forEach((p) => void p.then((h) => h.remove()));
  },
  exit: () => void App.exitApp(),
};

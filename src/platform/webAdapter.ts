export const webAdapter = {
  statusBar: (_darkBackground: boolean) => {},
  read: async (key: string) => localStorage.getItem(key),
  write: async (key: string, value: string) => localStorage.setItem(key, value),
  buzz: (strong: boolean) => navigator.vibrate?.(strong ? 32 : 12),
  connect: (back: () => void, hide: () => void) => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") back();
    };
    const visibility = () => {
      if (document.hidden) hide();
    };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
    };
  },
  exit: () => {},
};

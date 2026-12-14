import type { CapacitorConfig } from "@capacitor/cli";
export default {
  appId: "com.feastgrab.app",
  appName: "抓大餐",
  webDir: "dist",
  backgroundColor: "#fff1ce",
  plugins: {
    SystemBars: {
      insetsHandling: "native",
      initialViewportFitValueHint: "cover",
    },
  },
} satisfies CapacitorConfig;

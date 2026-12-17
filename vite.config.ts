import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

const base = `${process.env.PAGES_BASE || "/"}`.replace(/\/?$/, "/");

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon-32.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "每日英文",
        short_name: "每日英文",
        description: "Cervan 的每日英文練習",
        lang: "zh-Hant",
        dir: "ltr",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "portrait",
        background_color: "#f6f1e8",
        theme_color: "#f4efe6",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        globPatterns: ["**/*.{js,css,html,png,svg,ico,webmanifest,woff2}"],
      },
    }),
  ],
  build: { sourcemap: false },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});

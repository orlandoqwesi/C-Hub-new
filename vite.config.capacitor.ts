/**
 * Vite config for Capacitor (SPA) build.
 * This produces a plain client-side bundle in dist/capacitor/ with no SSR.
 * Run: npm run build:cap
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist/capacitor",
    emptyOutDir: true,
  },
});

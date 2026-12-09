import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, path.resolve(rootDir, ".."), "");
  const isTest = process.env.VITEST === "true";

  if (!isTest && command === "serve" && !env.PORT) {
    throw new Error("PORT is required. Copy .env.example to .env at the repo root.");
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: true,
      allowedHosts: ["desk-lm.tail97488.ts.net"],
      proxy: env.PORT
        ? {
            "/api": `http://127.0.0.1:${env.PORT}`,
          }
        : undefined,
    },
    test: {
      environment: "node",
      include: ["src/**/*.test.jsx"],
    },
  };
});

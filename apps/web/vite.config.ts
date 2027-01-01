import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL("../../", import.meta.url));
export default defineConfig(({ mode }) => {
  const port = process.env.PORT ?? loadEnv(mode, root, "PORT").PORT ?? "3001";
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
    throw new Error("Invalid API port");
  const proxy = { "/api": { target: "http://127.0.0.1:" + port } };
  return {
    plugins: [react()],
    envDir: root,
    server: { host: "127.0.0.1", port: 5173, strictPort: true, proxy },
    preview: { host: "127.0.0.1", port: 4173, strictPort: true, proxy },
    test: { environment: "jsdom" },
  };
});

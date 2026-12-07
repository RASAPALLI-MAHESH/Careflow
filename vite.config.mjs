import { defineConfig } from "vite";

export default defineConfig({
  root: "frontend",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rolldownOptions: {
      // This is a client-rendered app. React server-component directives do not apply.
      checks: { moduleLevelDirective: false },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "^/api/": "http://127.0.0.1:3100",
      "/health": "http://127.0.0.1:3100",
    },
  },
});

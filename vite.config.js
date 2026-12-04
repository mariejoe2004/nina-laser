import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { inboxPlugin } from "./server/inbox.js";

export default defineConfig({
  plugins: [react(), inboxPlugin()],
  server: {
    port: 5174,
    strictPort: true,
  },
});

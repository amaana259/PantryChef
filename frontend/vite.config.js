import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // lets the frontend call /api/... during `npm run dev` without CORS pain
      "/api": "http://localhost:5001",
    },
  },
});

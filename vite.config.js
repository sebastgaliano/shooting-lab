import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/shooting-lab/",   // <-- pon aquí el nombre exacto de tu repositorio
});

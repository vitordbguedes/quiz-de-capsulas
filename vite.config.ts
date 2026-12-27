import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // Caminhos relativos: o mesmo build funciona em qualquer endereço, na raiz ou dentro de outro site.
  base: "./",
  plugins: [react()],
});

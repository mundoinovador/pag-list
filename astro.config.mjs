import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",

  adapter:
    process.env.ASTRO_ADAPTER === "node"
      ? node({
          mode: "standalone",
        })
      : cloudflare(),

  integrations: [react()],

  vite: {
    plugins: [tailwindcss()],
  },
});

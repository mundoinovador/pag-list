// @ts-nocheck
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

const isDev = process.env.NODE_ENV === "development";

export default defineConfig({
  output: "server",

  adapter: isDev ? node({ mode: "standalone" }) : cloudflare(),

  integrations: [react()],

  vite: {
    plugins: [tailwindcss()],
  },
});

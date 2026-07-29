// @ts-check

import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import node from "@astrojs/node";
import cloudflare from "@astrojs/cloudflare";

const isDev = process.env.NODE_ENV === "development";

export default defineConfig({
  output: "server",

  adapter: isDev ? node({ mode: "standalone" }) : cloudflare(),

  integrations: [react()],

  vite: {
    // @ts-ignore
    plugins: [tailwindcss()],
  },
});

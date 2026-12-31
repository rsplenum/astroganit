import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";

// Fully static. Every calculation runs in the visitor's browser, so there is no server to pay for or to leak from.
export default defineConfig({
  site: process.env.SITE_URL ?? "https://astroganit.example",
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});

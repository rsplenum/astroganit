import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";

// Fully static. Every calculation runs in the visitor's browser, so there is no server to pay for or to leak from.
export default defineConfig({
  site: process.env.SITE_URL ?? "https://astroganit.example",
  build: { format: "file" }, // kundli.html, which Cloudflare serves at /kundli without a second trip
  integrations: [sitemap()],
  // Only our own files may run or load. Framing is refused in public/_headers, which a page cannot do for itself.
  security: { csp: { directives: ["default-src 'self'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "media-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'"] } },
  markdown: { syntaxHighlight: false },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});

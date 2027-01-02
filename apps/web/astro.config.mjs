import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import { ads } from "./src/ads.mjs";

// Pages are files, and every calculation runs in the visitor's browser. Only a paid question reaches a server (worker/).
export default defineConfig({
  site: process.env.SITE_URL ?? "https://astroganit.example",
  build: { format: "file" }, // kundli.html, which Cloudflare serves at /kundli without a second trip
  integrations: [sitemap({ filter: (p) => !/\/(answer|desk|offline)$|\/embed\//.test(p) }), ads(process.env.PUBLIC_ADSENSE_CLIENT)],
  // Only our own files may run or load. Framing is refused in public/_headers, which a page cannot do for itself.
  // Colours and lengths worked out from a chart are written on the marks themselves; that cannot run anything, so style attributes are allowed and style sheets still are not.
  security: { csp: { styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: "attribute" }] }, directives: ["default-src 'self'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "media-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'"] } },
  markdown: { syntaxHighlight: false },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});

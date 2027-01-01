/** Advertising, switched on by one setting: PUBLIC_ADSENSE_CLIENT=ca-pub-… at build time. Pages that carry an advertisement get Google's script and the looser policy it needs; every other page keeps the strict one. */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
/** Pages with a birth form, a question or an answer. An advertisement on one of these stops the build. */
const PRIVATE = /^([a-z]{2,3}\/)?(kundli|dosha|match|ask|answer|desk)\.html$/;
export const ads = (client) => ({ name: "ads", hooks: { "astro:build:done": async ({ dir, logger }) => {
  const root = fileURLToPath(dir), on = /^ca-pub-\d{10,}$/.test(client ?? ""); let n = 0;
  if (client && !on) throw new Error(`PUBLIC_ADSENSE_CLIENT should look like ca-pub-1234567890123456, not "${client}".`);
  for (const f of (await readdir(root, { recursive: true })).filter((x) => x.endsWith(".html"))) {
    const html = await readFile(join(root, f), "utf8");
    if (!html.includes('class="adsbygoogle"')) continue;
    if (PRIVATE.test(f)) throw new Error(`${f} holds birth details and may not carry an advertisement.`);
    await writeFile(join(root, f), html.replace(/<meta http-equiv="content-security-policy"[^>]*>/, `<meta http-equiv="content-security-policy" content="object-src 'none';base-uri 'none'"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`).replace("</body>", "<script>document.querySelectorAll('.adsbygoogle').forEach(function(){(window.adsbygoogle=window.adsbygoogle||[]).push({})})</script></body>"));
    n++;
  }
  if (on) await writeFile(join(root, "ads.txt"), `google.com, ${client.slice(3)}, DIRECT, f08c47fec0942fa0\n`);
  logger.info(on ? `advertisements on ${n} pages` : "advertisements are off");
} } });

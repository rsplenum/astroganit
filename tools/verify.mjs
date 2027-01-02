// One command for every check. Prints each check's result, and the output only of those that failed.
import { spawn } from "node:child_process";
const root = new URL("..", import.meta.url).pathname;
const run = (name, cmd, cwd = root) => new Promise((done) => {
  const t = Date.now(), p = spawn(cmd, { cwd, shell: true }); let out = "";
  p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d));
  p.on("close", (code) => { console.log(`${code === 0 ? "pass" : "FAIL"}  ${name}  (exit ${code}, ${((Date.now() - t) / 1000).toFixed(1)} s)`); if (code) console.log(out.split("\n").slice(-60).join("\n")); done(code); });
});
const codes = await Promise.all([
  run("engine types", "npx tsc --noEmit -p packages/engine"),
  run("report types", "npx tsc --noEmit -p packages/report"),
  run("every box of the sheet", "node packages/report/boxes.ts"),
  run("engine tests", "npx vitest run --root packages/engine"),
  run("money model", "node tools/money.mjs --check && node tools/platform.mjs --check"),
  run("site build", "npm run build", root + "apps/web").then((c) => c || Promise.all([run("site types", "npx tsc --noEmit -p .", root + "apps/web"), run("server types", "npx wrangler types -c wrangler.paid.jsonc --env-interface CfEnv worker/types.d.ts >/dev/null && npx tsc -p worker", root + "apps/web"), run("pages in a browser", "node tools/pages.mjs"), run("ready for Cloudflare", "npx wrangler deploy --dry-run"), run("paid question, end to end", "node tools/ask.mjs")]).then((x) => x.some(Boolean) ? 1 : 0)),
]);
process.exit(codes.some(Boolean) ? 1 : 0);

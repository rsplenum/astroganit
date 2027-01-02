/** The year's two books made outside the browser, for their pictures and for tests: the wall calendar and the tables. */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { press } from "../../../../packages/report/src/press.ts";
import { feasts, home } from "../i18n/feasts.ts";
import { keepsFeasts, LANGUAGES } from "../i18n/languages.ts";
import { townOf } from "../i18n/towns.ts";
import { words } from "../i18n/words.ts";
import { almanac, SCRIPT } from "./almanac.ts";
import { keeps } from "./month.ts";
import { eph } from "./server.ts";
import { tables } from "./tables.ts";

const from = join(process.cwd(), "../../packages/report"), text = (f: string) => readFileSync(join(from, "typ", f), "utf8");
export const LANGS = LANGUAGES.map((l) => l.code);
export async function make(lang: string, year: number, book: "almanac" | "tables" = "almanac"): Promise<Uint8Array> {
  const W = words(lang), town = townOf(lang), d = book === "tables" ? await tables(eph, town, year, W) : await almanac(eph, town, year, W, keepsFeasts(lang) ? feasts(lang) : {}, keeps(home(lang), town.place));
  const fonts = readdirSync(join(from, "fonts")).filter((f) => f.endsWith("ttf") && (f.startsWith("AnekLatin") || f.startsWith(SCRIPT[lang]))).map((name) => ({ name, data: new Uint8Array(readFileSync(join(from, "fonts", name))) }));
  const wasm = readFileSync(createRequire(join(from, "package.json")).resolve("@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm"));
  return (await press({ files: { "kit.typ": text("kit.typ"), "sky.typ": text("sky.typ"), [`${book}.typ`]: text(`${book}.typ`) }, fonts, wasm }))(d, `/${book}.typ`);
}

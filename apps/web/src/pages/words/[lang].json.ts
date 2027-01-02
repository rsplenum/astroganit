import { names } from "../../../../../packages/report/src/names.ts";
import { PATRA } from "../../../../../packages/words/patra.ts";
const files = import.meta.glob<Record<string, unknown>>("../../../../../packages/words/names/*.json", { eager: true, import: "default" });
/** Every word of the patrika that has no English in it, one file for each language, fetched only when someone asks for it. */
export const getStaticPaths = () => PATRA.map((lang) => ({ params: { lang } }));
export const GET = ({ params: { lang } }: { params: { lang: string } }) => new Response(JSON.stringify(names(lang, Object.entries(files).find(([k]) => k.endsWith(`/${lang}.json`))![1])), { headers: { "content-type": "application/json" } });

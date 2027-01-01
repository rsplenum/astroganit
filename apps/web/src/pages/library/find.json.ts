import { books, sayings } from "../../lib/shelf.ts";
/** Every plain-English meaning with its verse, for the search on the library page. */
export const GET = () => new Response(JSON.stringify(books.flatMap((b) => b.chapters.flatMap((c) => c.verses.flatMap((v) => { const s = sayings(b.id, c.n, v.n).says; return s.length ? [[b.id, c.n, v.n, s.map((x) => (x.name ? `${x.name}. ` : "") + x.says).join(" ")]] : []; })))), { headers: { "content-type": "application/json" } });

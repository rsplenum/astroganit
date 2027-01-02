/** The typesetter: Typst compiled to WebAssembly, run where the reader is. The birth never leaves the device. */
import init, { TypstCompilerBuilder } from "@myriaddreamin/typst-ts-web-compiler";
export interface Press { files: Record<string, string>; /** File name and contents. */ fonts: { name: string; data: Uint8Array }[]; wasm: BufferSource | URL | Response }
/** Bytes the typesetter holds. It keeps every page it has set, so a page set again and again fills it. */
export let held = () => 0;
export async function press(p: Press) {
  const w = await init({ module_or_path: p.wasm }); held = () => w.memory.buffer.byteLength;
  const b = new TypstCompilerBuilder(); b.set_dummy_access_model();
  for (const f of p.fonts) await b.add_raw_font(f.data);
  const c = await b.build();
  // The scripts at hand, for the style sheet: "Anek Tamil" from AnekTamil-Regular.ttf.
  const have = [...new Set(p.fonts.map((f) => f.name.replace(/[-_].*$/, "").replace(/(?<=[a-z])(?=[A-Z])/g, " ")))].filter((f) => f !== "Anek Latin" && !f.startsWith("Tiro"));
  c.add_source("/fonts.typ", `#let others = (${have.map((f) => JSON.stringify(f) + ",").join(" ")})`);
  for (const [name, text] of Object.entries(p.files)) c.add_source("/" + name, text);
  /** "pdf" for the paper, "vector" for the screen: src/screen.ts draws it. */
  return (data: unknown, main = "/main.typ", form: "pdf" | "vector" = "pdf", pictures: Record<string, Uint8Array> = {}): Uint8Array => {
    for (const [name, bytes] of Object.entries(pictures)) c.map_shadow("/" + name, bytes);
    c.map_shadow("/d.json", new TextEncoder().encode(JSON.stringify(data)));
    const r = c.compile(main, undefined, form, 1) as { result?: Uint8Array; hasError?: boolean; diagnostics?: unknown[] };
    if (!r.result) throw new Error("The report did not set: " + (r.diagnostics ?? []).map(String).filter((d) => /Error/.test(d)).slice(0, 6).join("\n"));
    return r.result;
  };
}

/** The typesetter: Typst compiled to WebAssembly, run where the reader is. The birth never leaves the device. */
import init, { TypstCompilerBuilder } from "@myriaddreamin/typst-ts-web-compiler";
export interface Press { files: Record<string, string>; /** File name and contents. */ fonts: { name: string; data: Uint8Array }[]; wasm: BufferSource | URL | Response }
export async function press(p: Press) {
  await init({ module_or_path: p.wasm });
  const b = new TypstCompilerBuilder(); b.set_dummy_access_model();
  for (const f of p.fonts) await b.add_raw_font(f.data);
  const c = await b.build();
  // The scripts at hand, for the style sheet: "Anek Tamil" from AnekTamil-Regular.ttf.
  const have = [...new Set(p.fonts.map((f) => f.name.replace(/[-_].*$/, "").replace(/(?<=[a-z])(?=[A-Z])/g, " ")))].filter((f) => f !== "Anek Latin" && !f.startsWith("Tiro"));
  c.add_source("/fonts.typ", `#let others = (${have.map((f) => JSON.stringify(f) + ",").join(" ")})`);
  for (const [name, text] of Object.entries(p.files)) c.add_source("/" + name, text);
  return (data: unknown, main = "/main.typ"): Uint8Array => {
    c.map_shadow("/d.json", new TextEncoder().encode(JSON.stringify(data)));
    const r = c.compile(main, undefined, "pdf", 1) as { result?: Uint8Array; hasError?: boolean; diagnostics?: unknown[] };
    if (!r.result) throw new Error("The report did not set: " + (r.diagnostics ?? []).map(String).filter((d) => /Error/.test(d)).slice(0, 6).join("\n"));
    return r.result;
  };
}

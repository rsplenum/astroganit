/** Draws a typeset page on a canvas, so that what is on the screen is what will be printed. */
import init, { RenderPageImageOptions, TypstRendererBuilder } from "@myriaddreamin/typst-ts-renderer";
export async function screen(wasm: BufferSource | URL | Response) {
  await init({ module_or_path: wasm });
  const r = await new TypstRendererBuilder().build();
  /** `made` is what the typesetter gives for "vector"; `wide` the width wanted, in dots. */
  return async (made: Uint8Array, page: number, wide: number): Promise<OffscreenCanvas> => {
    const s = r.session_from_artifact(made, "vector"), size = s.pages_info.page(page), scale = wide / size.width_pt, canvas = new OffscreenCanvas(Math.round(size.width_pt * scale), Math.round(size.height_pt * scale)), o = new RenderPageImageOptions();
    o.page_off = page; o.pixel_per_pt = scale; o.background_color = "#ffffff";
    try { await r.render_page_to_canvas(s, canvas.getContext("2d"), o); } finally { s.free(); }
    return canvas;
  };
}

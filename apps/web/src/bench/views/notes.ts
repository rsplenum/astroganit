import { esc, type View } from "../view.ts";
export const VIEW: View = {
  id: "notes", name: "Notes", about: "", group: "Reading", size: "s",
  draw: (x) => `<label><span class="sr-only">Notes on ${esc(x.who.name)}</span><textarea maxlength="2000">${esc(x.who.note ?? "")}</textarea></label><p class="soft cap">Kept on this device with the birth.</p>`,
  wire(el, x) { const t = el.querySelector("textarea")!; t.addEventListener("input", () => x.note(t.value)); },
};

/** Questions asked from this browser: only the secret part of each answer's address, kept here and nowhere else. */
const ok = (t: unknown): t is string => typeof t === "string" && /^[\w-]{24}$/.test(t);
export const asked = (): string[] => { try { return JSON.parse(localStorage.getItem("ag.asked") ?? "[]").filter(ok); } catch { return []; } };
export const remember = (t: string) => { if (ok(t)) try { localStorage.setItem("ag.asked", JSON.stringify([t, ...asked().filter((x) => x !== t)].slice(0, 20))); } catch {} };

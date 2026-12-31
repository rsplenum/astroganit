export const RAD = Math.PI / 180;
export const norm360 = (x: number) => ((x % 360) + 360) % 360;
/** Signed difference a - b in (-180, 180]. */
export const diff = (a: number, b: number) => { const d = norm360(a - b); return d > 180 ? d - 360 : d; };
/** Shortest separation, 0-180. */
export const sep = (a: number, b: number) => Math.abs(diff(a, b));
export const mod = (a: number, n: number) => ((a % n) + n) % n;
export const sind = (x: number) => Math.sin(x * RAD);
export const cosd = (x: number) => Math.cos(x * RAD);
export const tand = (x: number) => Math.tan(x * RAD);

/** 23.5 -> 23°30'00" */
export function dms(x: number, seconds = true): string {
  const total = seconds ? Math.floor(x * 3600 + 1e-6) : Math.floor(x * 60 + 1e-6) * 60;
  const d = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d}°${p(m)}'` + (seconds ? `${p(s)}"` : "");
}

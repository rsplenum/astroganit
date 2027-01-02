/** The old books the library holds in full, so that no other is asked for. */
export const HELD = new Set(Object.keys(import.meta.glob("../../../../library/*.json", { query: "?url" })).map((f) => f.split("/").pop()!.slice(0, -5)));

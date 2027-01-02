import { describe, expect, it } from "vitest";
import { cells, fromJhd, fromTable, readBirths, toJhd, zoneOk } from "../src/files.ts";

describe("births out of files", () => {
  it("reads a table with and without a first line of names", () => {
    const row = "Asha,1990-04-14,06:25,18.52,73.86,Asia/Kolkata,Pune, Maharashtra", a = fromTable(row).births[0];
    expect(a).toMatchObject({ name: "Asha", year: 1990, month: 4, day: 14, hour: 6, minute: 25, lat: 18.52, lon: 73.86, zone: "Asia/Kolkata", place: "Pune, Maharashtra" });
    const b = fromTable('Place,Latitude,Longitude,DOB,TOB,TZ,Name\n"Pune, Maharashtra",18.52,73.86,14/04/1990,6:25 AM,+05:30,"Asha ""A"""').births[0];
    expect(b).toMatchObject({ name: 'Asha "A"', month: 4, day: 14, hour: 6, zone: "+05:30", place: "Pune, Maharashtra" });
  });
  it("keeps a birth with no time, and says why a line was not read", () => {
    const r = fromTable("A,1990-04-14,,18,73,Asia/Kolkata\nB,1990-02-30,06:25,18,73,Asia/Kolkata\nC,1990-04-14,06:25,18,73,Nowhere/Town\nD,yesterday,1:00,1,1,UTC\nE,1990-04-14,12:10 am,1,1,UTC\nF,1990-04-14,6.25,1,1,UTC");
    expect(r.births.map((b) => [b.name, b.hour])).toEqual([["A", null], ["E", 0]]);
    expect(r.bad.map((b) => [b.line, b.why])).toEqual([[2, "no such date"], [3, "the time zone is not known"], [4, "no date such as 1990-04-14 or 14-04-1990"], [6, "the time is not written as 06:25"]]);
  });
  it("says how it read a date that could be two", () => { expect(fromTable("A,04-05-1990,06:25,18,73,UTC")).toMatchObject({ births: [{ day: 4, month: 5 }], check: /4 May/ }); });
  it("reads a Jagannatha Hora file, west counted as plus, and refuses one that does not hold together", () => {
    const f = "4\r\n14\r\n1990\r\n6.250000\r\n-5.300000\r\n-73.513600\r\n18.311200\r\n0.0\r\n-5.300000\r\n-5.300000\r\n0\r\n105\r\nPune\r\nIndia\r\n1\r\n", r = readBirths(f, "C:\\charts\\Asha V.jhd");
    expect(r.births[0]).toMatchObject({ name: "Asha V", year: 1990, month: 4, day: 14, hour: 6, minute: 25, lat: 18.52, lon: 73.86, zone: "+05:30", place: "Pune, India" }); expect(r.check).toMatch(/Check the time/);
    expect(fromJhd(f.replace("\r\n-5.300000", "\r\n5.300000")).bad[0].why).toMatch(/longitude/); expect(fromJhd(f.replace("6.250000", "6.750000")).bad[0].why).toMatch(/sixty/); expect(fromJhd("hello").births).toEqual([]);
  });
  it("writes a .jhd it reads back the same, either side of Greenwich and the equator", () => {
    for (const [lat, lon, zone, off] of [[18.52, 73.86, "+05:30", 19800], [40.7128, -74.006, "-05:00", -18000], [-33.8688, 151.2093, "+10:00", 36000]] as const) {
      const b = { name: "x", year: 1990, month: 4, day: 14, hour: 23, minute: 5, lat, lon, zone, place: "Town, Land" }, r = readBirths(toJhd(b, off), "x.jhd").births[0];
      expect(r).toMatchObject({ hour: 23, minute: 5, zone, place: "Town, Land" }); expect(Math.abs(r.lat - lat)).toBeLessThan(0.0002); expect(Math.abs(r.lon - lon)).toBeLessThan(0.0002);
    }
  });
  it("cells keep quotes, and zones are checked", () => { expect(cells('a,"b, c",d')).toEqual(["a", "b, c", "d"]); expect([zoneOk("+05:30"), zoneOk("+25:00"), zoneOk("Asia/Kolkata"), zoneOk("")]).toEqual([true, false, true, false]); });
});

// Shared by the checks: reads the real data files (the container format of prep/README.md, uncompressed) and sets up the
// engine for one kind of day with the right tables for yesterday, today and tomorrow (TECHNICAL-NOTES 3.4).
// Timetables come from data/built/native/, footpaths on real paths from data/walking/germany/containers/.
import fs from "node:fs";
import path from "node:path";
import { projectFolder, readStarterData, startEngine, DAY_SECONDS } from "./engine_host.mjs";

const ELEMENT_TYPES = { "1,0": Uint8Array, "2,0": Uint16Array, "4,0": Uint32Array, "4,1": Int32Array };
export const DAYS_OF_KIND = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"],
  saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] };

// Reads an uncompressed container. Returns { header: { content, service_date, station_count, trip_count, hop_count }, streams by name }.
export function readContainer(filePath) {
  const bytes = fs.readFileSync(filePath), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.subarray(0, 8).toString("latin1") !== "GTTDATA1") throw new Error(filePath + " is not a container");
  if (view.getUint32(16, true) !== 0) throw new Error(filePath + " is compressed; the checks read the .raw.bin files");
  const text = (start, length) => bytes.subarray(start, start + length).toString("latin1").replace(/\0+$/, "");
  const header = { content: text(20, 16), service_date: view.getUint32(36, true), station_count: view.getUint32(40, true), trip_count: view.getUint32(44, true), hop_count: view.getUint32(48, true) };
  const streams = {};
  for (let entry = 0, count = view.getUint32(12, true); entry < count; entry++) {
    const at = 64 + 40 * entry, type = ELEMENT_TYPES[bytes[at + 24] + "," + bytes[at + 25]];
    if (!type) throw new Error(`${filePath}: stream ${text(at, 24)} has a number type the checks do not know`);
    const elements = view.getUint32(at + 28, true), offset = view.getUint32(at + 32, true);
    streams[text(at, 24)] = new type(bytes.buffer.slice(bytes.byteOffset + offset, bytes.byteOffset + offset + elements * type.BYTES_PER_ELEMENT));
  }
  return { header, streams };
}

// The stations with the footpaths on real paths: { count, xy (metres, for distances), footpath_offsets, footpath_targets, footpath_seconds }.
export function readRealStations() {
  const stations = readContainer(path.join(projectFolder, "data/built/native/stations.raw.bin")).streams;
  const footpaths = readContainer(path.join(projectFolder, "data/walking/germany/containers/footpaths.raw.bin")).streams;
  const count = stations.latitude_e7.length, xy = new Float64Array(2 * count);
  for (let station = 0; station < count; station++) {
    const latitude = stations.latitude_e7[station] / 1e7, longitude = stations.longitude_e7[station] / 1e7;
    xy[2 * station] = longitude * 111320 * Math.cos(latitude * Math.PI / 180); xy[2 * station + 1] = latitude * 110574;
  }
  const names = (station) => Buffer.from(stations.names_utf8.subarray(stations.name_offsets[station], stations.name_offsets[station + 1])).toString("utf8");
  return { count, xy, names, change_row: stations.change_row, change_rows: stations.change_rows, footpath_offsets: Int32Array.from(footpaths.footpath_offsets), footpath_targets: Int32Array.from(footpaths.footpath_targets), footpath_seconds: Int32Array.from(footpaths.footpath_seconds) };
}
export const readRealDay = (kind) => readContainer(path.join(projectFolder, `data/built/native/service-day-${kind}.raw.bin`)).streams;

// The day's streams as the website's "D-Ticket only" setting uses them: the hops of every trip the Deutschlandticket does
// not cover lose their "may board" and "may alight" marks (the same lines as in web/worker.js).
export function onlyDeutschlandticket(day) {
  if (!day.trip_deutschlandticket) throw new Error("the service day has no Deutschlandticket marker");
  const hopFlags = day.hop_flags.slice();
  for (let trip = 0, hop = 0; trip < day.trip_hops.length; hop += day.trip_hops[trip++]) if (!day.trip_deutschlandticket[trip]) hopFlags.fill(0, hop, hop + day.trip_hops[trip]);
  return Object.assign({}, day, { hop_flags: hopFlags });
}

// Everything a check needs for one kind of day. dataName: "weekday", "friday", "saturday", "sunday" (real data) or "starter".
// withoutChangeTimes: every change takes 2 minutes. ticketMode: "all" (default) or "deutschlandticket" (real data only).
// Returns { stations, days: [yesterday, today, tomorrow], host (engine with the days loaded and chosen), servedStations, description }.
export async function prepare(dataName, ticketMode = "all", engineFile = undefined, withoutChangeTimes = false) {
  let stations, days, description;
  if (dataName === "starter") {
    const data = readStarterData(); stations = data.stations; days = [data.day, data.day, data.day];
    description = "starter data: one weekday table for yesterday, today and tomorrow, straight-line footpaths";
  } else {
    const kinds = DAYS_OF_KIND[dataName]; if (!kinds) throw new Error("unknown data: " + dataName + " (use weekday, friday, saturday, sunday or starter)");
    stations = readRealStations(); if (withoutChangeTimes) stations = Object.assign({}, stations, { change_row: undefined }); const loaded = {};
    days = kinds.map((kind) => loaded[kind] || (loaded[kind] = ticketMode === "deutschlandticket" ? onlyDeutschlandticket(readRealDay(kind)) : readRealDay(kind)));
    description = `real data, ${dataName}${ticketMode === "deutschlandticket" ? ", D-Ticket only" : ""}: yesterday = ${kinds[0]}, today = ${kinds[1]}, tomorrow = ${kinds[2]} table; footpaths on real paths`;
  }
  const host = await startEngine(stations, 65536, engineFile);
  if (days[0] === days[1] && days[1] === days[2]) { const table = host.loadTable(days[0]); host.chooseDays(table, table, table); }
  else host.chooseDays(host.loadTable(days[0], DAY_SECONDS), host.loadTable(days[1], 0, 2 * DAY_SECONDS), host.loadTable(days[2], 0, DAY_SECONDS));
  const served = new Uint8Array(stations.count);
  for (const day of days) { day.trip_first_station.forEach((station) => { served[station] = 1; }); day.hop_arrival_station.forEach((station) => { served[station] = 1; }); }
  const servedStations = [...served.keys()].filter((station) => served[station]);
  return { stations, days, host, servedStations, description };
}

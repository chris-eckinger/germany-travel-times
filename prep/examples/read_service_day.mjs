// Example: read a packed service day in JavaScript and print the same checksum as prep/verify_outputs.py.
//
// Run:  node prep/examples/read_service_day.mjs data/built/native/service-day-weekday.bin
//
// The layout is documented in prep/README.md. In Node this uses zlib; in a browser, inflate each stream with
//   new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const arrayTypes = { '0:1': Uint8Array, '0:2': Uint16Array, '0:4': Uint32Array, '1:1': Int8Array, '1:2': Int16Array, '1:4': Int32Array, '2:4': Float32Array, '2:8': Float64Array };

export function readContainer(fileBytes) {
  const view = new DataView(fileBytes.buffer, fileBytes.byteOffset, fileBytes.byteLength);
  const text = (offset, length) => { let end = offset; while (end < offset + length && fileBytes[end] !== 0) end++; return new TextDecoder().decode(fileBytes.subarray(offset, end)); };
  if (text(0, 8) !== 'GTTDATA1') throw new Error('not a container file');
  const header = { streamCount: view.getUint32(12, true), compression: view.getUint32(16, true), content: text(20, 16), serviceDate: view.getUint32(36, true),
    stationCount: view.getUint32(40, true), tripCount: view.getUint32(44, true), hopCount: view.getUint32(48, true), fillDate: view.getUint32(52, true) };
  const streams = {};
  for (let index = 0; index < header.streamCount; index++) {
    const entry = 64 + 40 * index;
    const elementBytes = view.getUint8(entry + 24), numberKind = view.getUint8(entry + 25);
    const elementCount = view.getUint32(entry + 28, true), offset = view.getUint32(entry + 32, true), storedBytes = view.getUint32(entry + 36, true);
    const stored = fileBytes.subarray(offset, offset + storedBytes);
    const raw = header.compression === 1 ? inflateSync(stored) : Uint8Array.from(stored);   // a copy, so the typed array is aligned
    const aligned = new Uint8Array(raw.byteLength); aligned.set(raw);
    streams[text(entry, 24)] = new arrayTypes[`${numberKind}:${elementBytes}`](aligned.buffer, 0, elementCount);
  }
  return { header, streams };
}

const { header, streams } = readContainer(readFileSync(process.argv[2]));
let hop = 0, nextMismatch = 0, nextLongRide = 0, nextLongDwell = 0, checksum = 0;
for (let trip = 0; trip < streams.trip_hops.length; trip++) {
  let station = streams.trip_first_station[trip], clock = streams.trip_start_time[trip];
  for (let position = 0; position < streams.trip_hops[trip]; position++, hop++) {
    let ride = streams.hop_ride[hop], dwell = streams.hop_dwell[hop];
    if (streams.long_ride_hop[nextLongRide] === hop) ride = streams.long_ride_seconds[nextLongRide++];
    if (streams.long_dwell_hop[nextLongDwell] === hop) dwell = streams.long_dwell_seconds[nextLongDwell++];
    if (streams.mismatch_hop[nextMismatch] === hop) station = streams.mismatch_station[nextMismatch++];
    clock += dwell;
    const arrivalStation = streams.hop_arrival_station[hop];
    checksum = (checksum + station + arrivalStation + clock + (clock + ride)) >>> 0;   // departure station, arrival station, departure, arrival
    clock += ride; station = arrivalStation;
  }
}
console.log(`streams: date ${header.serviceDate}, ${header.stationCount} stations, ${streams.trip_hops.length} trips, ${hop} hops, checksum ${checksum}`);

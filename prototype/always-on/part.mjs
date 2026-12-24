// One part of the network (a region, or the shared table) in an engine of its own.
const HEAD = { stations: 1, pairs: 2, crossings: 17 }, PAGE = 262144;
export const EXACT = 0, NEVER = 0x3fffffff;
export async function inflate(buffer) {
  const pieces = []; let length = 0; const reader = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; pieces.push(value); length += value.length; }
  return { pieces, length };
}
export class Part {
  // days: the kinds of day (0 to 3) for yesterday, today and tomorrow
  constructor(module, packed, days, ticket, rows) {
    const e = this.e = new WebAssembly.Instance(module, {}).exports; const file = e.allocate(packed.length); let at = file;
    for (const piece of packed.pieces) { this.bytes().set(piece, at); at += piece.length; }
    const head = new Int32Array(e.memory.buffer, file, 64), kinds = [...new Set(days)]; this.stations = head[HEAD.stations];
    const room = kinds.reduce((sum, kind) => sum + head[HEAD.crossings + kind], 0), rowsAt = this.put(rows);
    this.check(e.packed_stations(file, room, rows.length / 4, rowsAt));
    const last = (kind) => days[0] === kind && days[1] !== kind && days[2] !== kind, tables = new Map();
    for (const kind of kinds) { const only = days.filter((day) => day === kind).length === 1 ? days.indexOf(kind) : -1, table = e.packed_table(file, kind, ticket, only === 0 ? 86400 : 0, only === 2 ? 86400 : only === 1 ? 172800 : PAGE); this.check(table); tables.set(kind, table); }
    this.check(e.choose_days(...days.map((kind) => tables.get(kind))));
    this.count = e.crossings(); const view = (pointer) => new Int32Array(e.memory.buffer, pointer, this.count);
    const pair = view(e.crossing_pairs()), time = view(e.crossing_times()), table = view(e.crossing_tables()), end = view(e.crossing_ends());
    this.keys = Float64Array.from(pair, (value, index) => (value * 4 + table[index]) * 2 ** 20 + time[index]); this.ends = Int32Array.from(end);
    // room for what is handed over: lists of crossings, their values, the seeds
    const most = Math.max(3 * this.count, 4096); this.most = most; this.list = e.allocate(4 * most); this.triples = e.allocate(12 * most); this.seeds = [e.allocate(4 * most), e.allocate(4 * most), e.allocate(4 * most)]; this.access = [e.allocate(16384), e.allocate(16384)];
  }
  check(result) { if (result < 0) throw new Error("engine " + result); }
  bytes() { return new Uint8Array(this.e.memory.buffer); }
  put(array) { const at = this.e.allocate(Math.max(array.byteLength, 1)); this.bytes().set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), at); return at; }
  ints(at, count) { return new Int32Array(this.e.memory.buffer, at, count); }
  // The values at these crossings (numbers of this part): [position in the list, moment, arrival] three by three
  values(direction, list) { this.ints(this.list, list.length).set(list); const found = this.e.crossing_values(direction, list.length, this.list, this.triples); return this.ints(this.triples, 3 * found).slice(); }
  // stations, seconds: the place's list in this part; triples with "target": crossing of this part per position in the list
  scan(direction, stations, seconds, given) {
    let count = 0; const [at, leave, arrive] = this.seeds.map((pointer) => this.ints(pointer, this.most));
    for (const { triples, targets } of given) for (let index = 0; index < triples.length; index += 3) { at[count] = this.stations + targets[triples[index]]; leave[count] = triples[index + 1] + 3600; arrive[count++] = triples[index + 2]; }
    this.ints(this.access[0], 4096).set(stations); this.ints(this.access[1], 4096).set(seconds);
    this.e.set_seeds(count, ...this.seeds); this.check(this.e.scan(direction, stations.length, ...this.access, 1));
  }
}
// For each part: its crossings that hand values in (end 1 or 0), with the number of the same crossing in the shared table
export function link(shared, part) {
  if (!shared.index) { shared.index = new Map(); for (let at = 0; at < shared.count; at++) shared.index.set(shared.keys[at], at); }
  const of = (end) => { const own = [], theirs = []; for (let at = 0; at < part.count; at++) if (part.ends[at] === end) { const there = shared.index.get(part.keys[at]); if (there !== undefined) { own.push(at); theirs.push(there); } } return { own: Int32Array.from(own), theirs: Int32Array.from(theirs) }; };
  return [of(0), of(1)];
}

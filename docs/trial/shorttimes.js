// The times at stations as bytes, a third to a half of what the numbers take: seven bits a byte. Both numbers of a pair fall along a list, so only the
// steps are written; the last seven bits of the arrival often stay the same. Every station begins anew, so its bytes can be taken out and put
// together with those of others (regionmap.js) without reading them. A station without times is one byte, 0.
// Used by regionhelper.js (writes), regionmap.js (picks stations) and tileworker.js (reads, and compresses them for keeping).

// Writes station after station. add(pairs, first, count): the next station, its pairs from pairs[first] on; done(): { bytes, starts }, starts: station -> its first byte.
export function writeTimes(stationCount, pairCount) {
  let bytes = new Uint8Array(1024 + stationCount + 5 * pairCount), at = 0, station = 0; const starts = new Uint32Array(stationCount + 1);
  const signed = (number) => ((number << 1) ^ (number >> 31)) >>> 0;
  return {
    add(pairs, first, count) {
      const most = at + 5 + 12 * count; if (most > bytes.length) { const larger = new Uint8Array(Math.ceil(1.3 * most)); larger.set(bytes.subarray(0, at)); bytes = larger; }
      const put = (number) => { while (number > 127) { bytes[at++] = (number & 127) | 128; number >>>= 7; } bytes[at++] = number; };
      put(count);
      let leave = 0, arrive = 0, rest = -1;
      for (let pair = first; pair < first + 2 * count; pair += 2) {
        const nextLeave = pairs[pair], nextArrive = pairs[pair + 1] >> 7, nextRest = pairs[pair + 1] & 127, isOther = nextRest === rest ? 0 : 1;
        put(signed(leave - nextLeave)); put(2 * signed(arrive - nextArrive) + isOther); if (isOther) bytes[at++] = nextRest;
        leave = nextLeave; arrive = nextArrive; rest = nextRest;
      }
      starts[++station] = at;
    },
    done: () => ({ bytes: bytes.slice(0, at), starts }),
  };
}

// numbers: how many the pairs take together, each list filled up to an even number of pairs, as the engine wants them.
export function readTimes({ stations, numbers, bytes }) {
  const counts = new Uint32Array(stations), pairs = new Int32Array(numbers);
  let at = 0, pair = 0;
  // Numbers of up to 32 bits; the last of five bytes can go beyond the sign bit, which >>> puts right.
  const get = () => { let byte = bytes[at++]; if (byte < 128) return byte; let number = byte & 127, shift = 7; do { byte = bytes[at++]; number |= (byte & 127) << shift; shift += 7; } while (byte > 127); return number >>> 0; }, unsigned = (number) => (number >>> 1) ^ -(number & 1);
  for (let station = 0; station < stations; station++) {
    const count = counts[station] = get();
    let leave = 0, arrive = 0, rest = 0;
    for (let one = 0; one < count; one++, pair += 2) { leave -= unsigned(get()); const step = get(); arrive -= unsigned(step >>> 1); if (step & 1) rest = bytes[at++]; pairs[pair] = leave; pairs[pair + 1] = arrive * 128 + rest; }
    pair += 2 * (count & 1);
  }
  return { counts, pairs };
}
// Where the bytes of each station begin, and how many pairs it has, without the times themselves.
export function placesOfTimes({ stations, bytes }) {
  const counts = new Uint32Array(stations), starts = new Uint32Array(stations + 1); let at = 0;
  const skip = () => { const isOdd = bytes[at] & 1; while (bytes[at++] > 127); return isOdd; }, count = () => { let number = 0, shift = 0, byte; do { byte = bytes[at++]; number |= (byte & 127) << shift; shift += 7; } while (byte > 127); return number; };
  for (let station = 0; station < stations; station++) { for (let left = counts[station] = count(); left > 0; left--) { skip(); if (skip()) at++; } starts[station + 1] = at; }
  return { counts, starts };
}

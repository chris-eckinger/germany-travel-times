// The compact layout for the hourly sums of a list of places: what the site serves ready-made for the prestored lists
// and what the page keeps in the browser for lists it has calculated. It has no imports, so the build (prestore_lists.mjs,
// run by Node) and the page use this one file.
//
// What is kept is, per tile and hour, the mean over the places in whole minutes (the sums divided by the sum of the
// weights, rounded), allowed to be off by a few further minutes, and per place the tiles that have hours without a
// connection, exactly. So it is not exact. How far off is set by two numbers: `tolerance`, whole minutes, and
// `toleranceShare`, a share of the value for long times, where a few minutes change nothing on the map (the colour steps
// there are an hour wide and more). A value read back differs from the calculated one by at most
// 0.5 + the larger of tolerance and toleranceShare x the value (rounded) minutes, give or take the little by which the
// predicted value, which sets the step, differs from the value itself.
//
// How it gets small: neighbouring hours of a tile, and the same hours of a tile nearby, are much alike. Every value is
// predicted as (the hour before) + (what a reference tile did between these two hours); the reference is the one of the
// `referenceCount` tiles before it that predicts best. Only the difference to the prediction is written, with an adaptive
// binary range coder (the scheme of LZMA): small differences, by far the most, take a fraction of a bit. With a tolerance
// the difference is written in steps of 2 x tolerance + 1 minutes (the tolerance that belongs to the predicted value),
// and the prediction goes on from the values as they will be read back, so the deviations do not add up.
//
// File: "GTTSUMS1", u32 length of the description, the description (JSON, UTF-8), then the coded stream.
const HOURS = 24, DAY_MINUTES = 1440, MAGIC = "GTTSUMS1";
const UNARY_LENGTH = 14, MODELS_PER_CONTEXT = UNARY_LENGTH + 2;       // "is zero", "is negative", then the unary steps
const CONTEXT_COUNT = 64 + 8, FIRST_HOUR_CONTEXT = 64;
// How large a difference nearby was, in 8 classes; the coder learns each class by itself.
const SIZE_CLASS = new Uint8Array(64);
for (let size = 0; size < 64; size++) SIZE_CLASS[size] = size < 4 ? size : size < 6 ? 4 : size < 10 ? 5 : size < 20 ? 6 : 7;
const classOf = (difference) => SIZE_CLASS[difference < 0 ? (difference < -63 ? 63 : -difference) : (difference > 63 ? 63 : difference)];

function createEncoder() {
  let bytes = new Uint8Array(1 << 20), length = 0, low = 0, range = 0xFFFFFFFF, cache = 0, cacheSize = 1;
  const put = (byte) => { if (length === bytes.length) { const larger = new Uint8Array(bytes.length * 2); larger.set(bytes); bytes = larger; } bytes[length++] = byte; };
  function shiftLow() {
    if (low < 0xFF000000 || low > 0xFFFFFFFF) {
      const carry = low > 0xFFFFFFFF ? 1 : 0;
      let waiting = cache;
      do { put((waiting + carry) & 0xFF); waiting = 0xFF; } while (--cacheSize !== 0);
      cache = Math.floor(low / 16777216) & 0xFF;
    }
    cacheSize++;
    low = (low % 16777216) * 256;
  }
  return {
    bit(models, index, bit) {
      const bound = (range >>> 11) * models[index];
      if (bit) { low += bound; range = (range - bound) >>> 0; models[index] -= models[index] >>> 5; }
      else { range = bound; models[index] += (2048 - models[index]) >>> 5; }
      while (range < 16777216) { range = (range << 8) >>> 0; shiftLow(); }
    },
    plainBit(bit) {
      range >>>= 1;
      if (bit) low += range;
      while (range < 16777216) { range = (range << 8) >>> 0; shiftLow(); }
    },
    finish() { for (let index = 0; index < 5; index++) shiftLow(); return bytes.subarray(0, length); },
  };
}
function createDecoder(bytes) {
  let at = 5, range = 0xFFFFFFFF, code = ((bytes[1] << 24) | (bytes[2] << 16) | (bytes[3] << 8) | bytes[4]) >>> 0;
  return {
    bit(models, index) {
      const bound = (range >>> 11) * models[index];
      let bit;
      if (code < bound) { range = bound; models[index] += (2048 - models[index]) >>> 5; bit = 0; }
      else { code = (code - bound) >>> 0; range = (range - bound) >>> 0; models[index] -= models[index] >>> 5; bit = 1; }
      while (range < 16777216) { range = (range << 8) >>> 0; code = ((code << 8) | bytes[at++]) >>> 0; }
      return bit;
    },
    plainBit() {
      range >>>= 1;
      let bit = 0;
      if (code >= range) { code = (code - range) >>> 0; bit = 1; }
      while (range < 16777216) { range = (range << 8) >>> 0; code = ((code << 8) | bytes[at++]) >>> 0; }
      return bit;
    },
    isPastEnd: () => at > bytes.length + 4,
  };
}
const newModels = (count) => new Uint16Array(count).fill(1024);

// A whole number, positive or negative, small ones cheapest. models: MODELS_PER_CONTEXT per context.
function writeNumber(coder, models, context, number) {
  const base = context * MODELS_PER_CONTEXT;
  if (number === 0) { coder.bit(models, base, 0); return; }
  coder.bit(models, base, 1); coder.bit(models, base + 1, number < 0 ? 1 : 0);
  let rest = (number < 0 ? -number : number) - 1;
  for (let step = 0; step < UNARY_LENGTH; step++) { if (rest === 0) { coder.bit(models, base + 2 + step, 0); return; } coder.bit(models, base + 2 + step, 1); rest--; }
  // What is left, rare and large: its number of binary digits in unary, then the digits.
  let digits = 0;
  while ((rest + 1) >>> (digits + 1)) digits++;
  for (let index = 0; index < digits; index++) coder.plainBit(1);
  coder.plainBit(0);
  for (let index = digits - 1; index >= 0; index--) coder.plainBit(((rest + 1) >>> index) & 1);
}
function readNumber(coder, models, context) {
  const base = context * MODELS_PER_CONTEXT;
  if (!coder.bit(models, base)) return 0;
  const negative = coder.bit(models, base + 1);
  let size = 1, step = 0;
  while (step < UNARY_LENGTH && coder.bit(models, base + 2 + step)) { size++; step++; }
  if (step === UNARY_LENGTH) {
    let digits = 0, rest = 1;
    while (coder.plainBit()) { if (++digits > 30) throw new Error("damaged"); }
    for (let index = 0; index < digits; index++) rest = (rest << 1) | coder.plainBit();
    size += rest - 1;
  }
  return negative ? -size : size;
}
// A number from 0 to 63, through a tree of 6 learned bits.
function writeChoice(coder, models, choice) { let node = 1; for (let index = 5; index >= 0; index--) { const bit = (choice >>> index) & 1; coder.bit(models, node, bit); node = (node << 1) | bit; } }
function readChoice(coder, models) { let node = 1; for (let index = 0; index < 6; index++) node = (node << 1) | coder.bit(models, node); return node - 64; }

const pauseNow = () => new Promise((resolve) => setTimeout(resolve, 0));
// Lets the page breathe during a long loop: resolves at once, or after a pause when `breathe` says that time is up.
const TILES_PER_SLICE = 4096;

// content: { tileCount, sums (weight x minutes per tile and hour), weightSum, tolerance, toleranceShare, referenceCount (1 to 64),
//            description (any JSON, comes back from decodeSums), gaps: [{ tiles: Uint32Array, hours: Uint32Array }] per place }
// slow: true when the page should stay smooth while this runs (it then pauses every few milliseconds).
// Resolves to a Uint8Array.
export async function encodeSums(content, slow) {
  const { tileCount, sums, weightSum, gaps } = content, referenceCount = Math.max(1, Math.min(64, content.referenceCount || 1));
  const tolerance = Math.max(0, Math.round(content.tolerance || 0)), toleranceShare = Math.max(0, Number(content.toleranceShare) || 0);
  const widthAt = (predicted) => 2 * Math.max(tolerance, Math.round(Math.min(predicted, DAY_MINUTES) * toleranceShare)) + 1;
  // values: the exact whole minutes at first; each tile's are replaced by what will be read back once it is written.
  const values = new Int16Array(tileCount * HOURS), factor = 1 / weightSum, exact = new Int32Array(HOURS);
  for (let index = 0; index < values.length; index++) values[index] = Math.round(sums[index] * factor);
  const coder = createEncoder(), models = newModels(CONTEXT_COUNT * MODELS_PER_CONTEXT), choiceModels = newModels(64);
  const differencesBefore = new Int32Array(HOURS), differences = new Int32Array(HOURS), bitsOf = new Float32Array(1024);
  for (let size = 0; size < 1024; size++) bitsOf[size] = Math.log2(1 + size);
  let sliceStarted = Date.now();
  for (let tile = 0, base = 0; tile < tileCount; tile++, base += HOURS) {
    // The reference: the tile before this one, up to referenceCount back, whose course over the day predicts this one best.
    let best = 1, bestCost = Infinity;
    for (let back = 1; back <= referenceCount && bestCost > 0; back++) {
      const reference = base - back * HOURS;
      const hasReference = reference >= 0;
      let before = 0, cost = 0;
      for (let hour = 0; hour < HOURS && cost < bestCost; hour++) {
        const predicted = hour ? before + (hasReference ? values[reference + hour] - values[reference + hour - 1] : 0) : (hasReference ? values[reference] : 0);
        const width = widthAt(predicted), difference = Math.round((values[base + hour] - predicted) / width);
        cost += bitsOf[Math.min(1023, Math.abs(difference))]; before = predicted + difference * width;
      }
      if (cost < bestCost) { bestCost = cost; best = back; }
      if (!hasReference) break;
    }
    writeChoice(coder, choiceModels, best - 1);
    const reference = base - best * HOURS, hasReference = reference >= 0;
    for (let hour = 0; hour < HOURS; hour++) exact[hour] = values[base + hour];
    const first = hasReference ? values[reference] : 0;
    let difference = Math.round((exact[0] - first) / widthAt(first));
    writeNumber(coder, models, FIRST_HOUR_CONTEXT + classOf(differencesBefore[0]), difference); differences[0] = difference;
    values[base] = first + difference * widthAt(first);
    for (let hour = 1; hour < HOURS; hour++) {
      const predicted = values[base + hour - 1] + (hasReference ? values[reference + hour] - values[reference + hour - 1] : 0);
      const context = classOf(difference) * 8 + classOf(differencesBefore[hour]), width = widthAt(predicted);
      difference = Math.round((exact[hour] - predicted) / width);
      writeNumber(coder, models, context, difference); differences[hour] = difference;
      values[base + hour] = predicted + difference * width;
    }
    differencesBefore.set(differences);
    if (slow && tile % TILES_PER_SLICE === 0 && Date.now() - sliceStarted > 12) { await pauseNow(); sliceStarted = Date.now(); }
  }
  // Per place: the tiles with hours that have no connection (steps between tile numbers) and which hours (often the same
  // as for the tile before: one bit then).
  const gapModels = newModels(4 * MODELS_PER_CONTEXT), sameModels = newModels(2), hourModels = newModels(HOURS);
  for (const place of gaps) {
    let tileBefore = -1, hoursBefore = 0;
    for (let index = 0; index < place.tiles.length; index++) {
      writeNumber(coder, gapModels, 0, place.tiles[index] - tileBefore - 1); tileBefore = place.tiles[index];
      const hours = place.hours[index];
      coder.bit(sameModels, 0, hours === hoursBefore ? 0 : 1);
      if (hours !== hoursBefore) for (let hour = 0; hour < HOURS; hour++) coder.bit(hourModels, hour, (hours >>> hour) & 1);
      hoursBefore = hours;
    }
  }
  const coded = coder.finish();
  const description = new TextEncoder().encode(JSON.stringify({ tileCount, weightSum, tolerance, toleranceShare, referenceCount, gapCounts: gaps.map((place) => place.tiles.length), description: content.description }));
  const file = new Uint8Array(12 + description.length + coded.length);
  file.set(new TextEncoder().encode(MAGIC)); new DataView(file.buffer).setUint32(8, description.length, true);
  file.set(description, 12); file.set(coded, 12 + description.length);
  return file;
}

// Reads what encodeSums wrote. Resolves to { tileCount, weightSum, tolerance, description, sums: Float32Array, gaps } or to
// null when the file does not fit together.
// pick: { numbers: Uint32Array (rising), ofCount }: when the file holds ofCount tiles, only these of its tiles come back,
// numbered in their order (the coarse tiles out of a file for the mixed tile set).
export async function decodeSums(buffer, slow, pick) {
  try {
    const file = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (new TextDecoder().decode(file.subarray(0, 8)) !== MAGIC) return null;
    const descriptionLength = new DataView(file.buffer, file.byteOffset, file.byteLength).getUint32(8, true);
    const header = JSON.parse(new TextDecoder().decode(file.subarray(12, 12 + descriptionLength)));
    const { tileCount, weightSum, tolerance } = header, toleranceShare = header.toleranceShare || 0;
    if (!(tileCount > 0) || !(weightSum > 0) || !(tolerance >= 0)) return null;
    const widthAt = (predicted) => 2 * Math.max(tolerance, Math.round(Math.min(predicted, DAY_MINUTES) * toleranceShare)) + 1;
    const coder = createDecoder(file.subarray(12 + descriptionLength)), models = newModels(CONTEXT_COUNT * MODELS_PER_CONTEXT), choiceModels = newModels(64);
    const values = new Int16Array(tileCount * HOURS), differencesBefore = new Int32Array(HOURS), differences = new Int32Array(HOURS);
    let sliceStarted = Date.now();
    for (let tile = 0, base = 0; tile < tileCount; tile++, base += HOURS) {
      const reference = base - (readChoice(coder, choiceModels) + 1) * HOURS, hasReference = reference >= 0;
      let difference = readNumber(coder, models, FIRST_HOUR_CONTEXT + classOf(differencesBefore[0]));
      const first = hasReference ? values[reference] : 0;
      values[base] = first + difference * widthAt(first); differences[0] = difference;
      for (let hour = 1; hour < HOURS; hour++) {
        const predicted = values[base + hour - 1] + (hasReference ? values[reference + hour] - values[reference + hour - 1] : 0);
        difference = readNumber(coder, models, classOf(difference) * 8 + classOf(differencesBefore[hour]));
        values[base + hour] = predicted + difference * widthAt(predicted); differences[hour] = difference;
      }
      differencesBefore.set(differences);
      if (slow && tile % TILES_PER_SLICE === 0 && Date.now() - sliceStarted > 12) { await pauseNow(); sliceStarted = Date.now(); }
    }
    const gapModels = newModels(4 * MODELS_PER_CONTEXT), sameModels = newModels(2), hourModels = newModels(HOURS), gaps = [];
    for (const count of header.gapCounts) {
      if (!(count >= 0 && count <= tileCount)) return null;
      const place = { tiles: new Uint32Array(count), hours: new Uint32Array(count) };
      let tileBefore = -1, hoursBefore = 0;
      for (let index = 0; index < count; index++) {
        tileBefore = place.tiles[index] = tileBefore + 1 + readNumber(coder, gapModels, 0);
        if (coder.bit(sameModels, 0)) { hoursBefore = 0; for (let hour = 0; hour < HOURS; hour++) hoursBefore |= coder.bit(hourModels, hour) << hour; }
        place.hours[index] = hoursBefore;
        if (tileBefore >= tileCount) return null;
      }
      gaps.push(place);
    }
    if (coder.isPastEnd()) return null;                    // cut short
    if (pick && pick.ofCount === tileCount) {
      const numbers = pick.numbers, sums = new Float32Array(numbers.length * HOURS);
      for (let index = 0, at = 0; index < numbers.length; index++) for (let hour = 0, from = numbers[index] * HOURS; hour < HOURS; hour++) sums[at++] = Math.max(0, values[from + hour]) * weightSum;
      const pickedGaps = gaps.map((place) => {
        const tiles = [], hours = [];
        for (let index = 0, at = 0; index < place.tiles.length; index++) { while (at < numbers.length && numbers[at] < place.tiles[index]) at++; if (at < numbers.length && numbers[at] === place.tiles[index]) { tiles.push(at); hours.push(place.hours[index]); } }
        return { tiles: Uint32Array.from(tiles), hours: Uint32Array.from(hours) };
      });
      return { tileCount: numbers.length, weightSum, tolerance, toleranceShare, description: header.description, sums, gaps: pickedGaps, picked: true };
    }
    const sums = new Float32Array(tileCount * HOURS);
    for (let index = 0; index < sums.length; index++) sums[index] = Math.max(0, values[index]) * weightSum;
    return { tileCount, weightSum, tolerance, toleranceShare, description: header.description, sums, gaps };
  } catch (error) { return null; }
}

// One place's result in the same layout: minutes is a Uint16Array of 24 values per tile, 1440 (or more) = no connection.
// The hours without a connection are kept exactly (as the gaps of one place); all other values within the tolerance.
// options: { tolerance, toleranceShare, referenceCount }. Resolves to a Uint8Array.
export async function encodeSingle(minutes, tileCount, options, slow) {
  const gapTiles = [], gapHours = [];
  for (let tile = 0, at = 0; tile < tileCount; tile++) {
    let gaps = 0;
    for (let hour = 0; hour < HOURS; hour++, at++) if (minutes[at] >= DAY_MINUTES) gaps |= 1 << hour;
    if (gaps) { gapTiles.push(tile); gapHours.push(gaps); }
  }
  return encodeSums({ tileCount, sums: minutes, weightSum: 1, gaps: [{ tiles: Uint32Array.from(gapTiles), hours: Uint32Array.from(gapHours) }],
    tolerance: options.tolerance, toleranceShare: options.toleranceShare, referenceCount: options.referenceCount, description: { single: true } }, slow);
}
// Reads what encodeSingle wrote. Resolves to a Uint16Array like the one that was packed, or to null.
export async function decodeSingle(buffer, slow) {
  const decoded = await decodeSums(buffer, slow);
  if (!decoded || !decoded.description || !decoded.description.single || decoded.gaps.length !== 1) return null;
  const minutes = new Uint16Array(decoded.sums.length), longest = DAY_MINUTES - 1, gaps = decoded.gaps[0];
  for (let at = 0; at < minutes.length; at++) minutes[at] = decoded.sums[at] < longest ? decoded.sums[at] : longest;
  for (let index = 0; index < gaps.tiles.length; index++) for (let hour = 0, base = gaps.tiles[index] * HOURS; hour < HOURS; hour++) if ((gaps.hours[index] >>> hour) & 1) minutes[base + hour] = DAY_MINUTES;
  return minutes;
}

// "Hear the map": the time under the pointer or finger as a soft instrument. Made in the browser: no sound files, no library, nothing is loaded or sent.
// One note per colour field of the legend, from high and close (short trips) to low and distant (long ones), all from one five-note scale, so that no
// two of them clash. Each of the five ranges has its own quiet chord, heard when one stays in it. Notes keep to a beat, thin out in a quick movement,
// and stop when the hand rests. Nothing sounds before the button has been pressed.
export const CHARACTERS = [{ key: "harp", label: "Harp" }, { key: "vibraphone", label: "Vibraphone" }, { key: "strings", label: "Strings" }];
const BEAT = 0.15, AHEAD = 0.03, QUIET_AFTER = 1.1, STAY = 0.4, CHORDS_APART = 1.6, BASSES_APART = 0.6, MOST_VOICES = 18;                                  // seconds; voices at once
const NOTES = [78, 76, 74, 71, 69, 66, 64, 62, 59, 57, 54, 52, 50, 47, 45];                                                      // F sharp 5 down to A 2: D major without its two sharp-edged notes
const CHORDS = [[50, 57, 66], [47, 54, 62], [45, 52, 59], [40, 52, 59], [38, 50, 57]];                                           // per range, from notes of the same scale; the first is its bass
const DISTANCE = [{ open: 4200, near: 0.95, room: 0.16 }, { open: 3200, near: 0.85, room: 0.24 }, { open: 2300, near: 0.72, room: 0.36 }, { open: 1500, near: 0.56, room: 0.5 }, { open: 950, near: 0.42, room: 0.66 }];
const SOUNDS = {      // partials: strength of the overtones; attack, fall: seconds; bite: how much brighter the first moment is; loud: evens the three out
  harp: { partials: [1, 0.42, 0.2, 0.1, 0.05, 0.03], attack: 0.008, fall: 1.5, bite: 1.6, loud: 2.1 },
  vibraphone: { partials: [1, 0.02, 0.01, 0.16, 0, 0, 0, 0, 0, 0.02], attack: 0.022, fall: 1.8, bite: 1, tremble: 4.6, loud: 1.7 },
  strings: { partials: [1, 0.5, 0.34, 0.2, 0.13, 0.08, 0.05], attack: 0.2, hold: 0.3, fall: 1.1, bite: 0.8, spread: 5, loud: 1 },
};
const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

// context: a running AudioContext, or an OfflineAudioContext for a recording. ranges: COLOUR_RANGES of the page.
export function createInstrument(context, ranges, character = "harp", volume = 0.6) {
  const sound = SOUNDS[character], wave = context.createPeriodicWave(new Float32Array(sound.partials.length + 1), new Float32Array([0, ...sound.partials]));
  const out = context.createGain(), calm = context.createDynamicsCompressor(), near = context.createGain(), room = context.createGain(), echo = context.createConvolver();
  out.gain.value = volume; calm.threshold.value = -20; calm.ratio.value = 3; calm.attack.value = 0.01; calm.release.value = 0.3;
  echo.buffer = hall(context); near.connect(calm); room.connect(echo); echo.connect(calm); calm.connect(out); out.connect(context.destination);
  const firstOf = []; ranges.reduce((sum, range, index) => (firstOf[index] = sum) + range.colours.length, 0);
  // Where a time stands: its range, and its field among all fields of the legend.
  const placeOf = (minutes) => { let range = ranges.findIndex((one) => minutes < one.upTo); if (range < 0) return null; return { range, field: firstOf[range] + ranges[range].borders.filter((border) => minutes >= border).length }; };
  let wanted = null, side = 0, movedAt = -9, nextBeat = 0, last = -1, before = -1, lastAt = -9, busy = 0, rangeNow = -1, rangeSince = 0, chordOf = -1, chordAt = -9, bassOf = -1, bassAt = -9, ends = [];
  const heard = [];                                        // for checks: [time, note, strength]
  function sing(note, at, strength, range, { slow = 1, pan = 0 } = {}) {
    ends = ends.filter((end) => end > at); if (ends.length >= MOST_VOICES) return;
    const far = DISTANCE[range], tone = context.createGain(), filter = context.createBiquadFilter(), place = context.createStereoPanner(), dry = context.createGain(), wet = context.createGain(), attack = sound.attack * slow, end = at + attack + (sound.hold || 0) * slow + sound.fall * slow * (1 + range * 0.12);
    filter.type = "lowpass"; filter.Q.value = 0.3; const open = Math.min(9000, Math.max(far.open, pitch(note) * 1.6));
    filter.frequency.setValueAtTime(open * sound.bite, at); filter.frequency.exponentialRampToValueAtTime(open, at + 0.12 * slow + attack); filter.frequency.exponentialRampToValueAtTime(Math.max(300, open * 0.45), end);
    // Low notes need more strength to seem equally loud, above all from a phone.
    const peak = strength * sound.loud * 0.2 * (1 + (78 - note) / 60) * (1 - range * 0.11);
    tone.gain.setValueAtTime(0.0001, at); tone.gain.linearRampToValueAtTime(peak, at + attack); tone.gain.setValueAtTime(peak, at + attack + (sound.hold || 0) * slow); tone.gain.exponentialRampToValueAtTime(0.0002, end); tone.gain.linearRampToValueAtTime(0, end + 0.03);
    dry.gain.value = far.near; wet.gain.value = far.room; place.pan.value = pan * 0.5;
    const detunes = sound.spread ? [-sound.spread, sound.spread] : [0]; let left = detunes.length; ends.push(end);
    for (const detune of detunes) {
      const string = context.createOscillator(); string.setPeriodicWave(wave); string.frequency.value = pitch(note); string.detune.value = detune; string.connect(tone); string.start(at); string.stop(end + 0.05);
      string.onended = () => { if (!--left) place.disconnect(); };
    }
    if (sound.tremble) { const wobble = context.createOscillator(), depth = context.createGain(); wobble.frequency.value = sound.tremble; wobble.connect(depth); depth.connect(dry.gain); depth.gain.value = far.near * 0.16; wobble.start(at); wobble.stop(end + 0.05); }
    tone.connect(filter); filter.connect(place); place.connect(dry); place.connect(wet); dry.connect(near); wet.connect(room); heard.push([at, note, strength]);
  }
  return {
    heard, again() { last = before = -1; }, end() { out.gain.setTargetAtTime(0, context.currentTime, 0.1); setTimeout(() => out.disconnect(), 800); },
    setVolume(value) { out.gain.setTargetAtTime(value, context.currentTime, 0.05); },
    // minutes: the time under the pointer (null: nothing there, NaN: no connection); across: -1 left to 1 right.
    move(minutes, across, now) {
      movedAt = now; side = across; if (minutes === null) return;
      wanted = minutes === minutes ? placeOf(minutes) : null; const range = wanted ? wanted.range : -1;
      if (range !== rangeNow) { rangeNow = range; rangeSince = now; }
    },
    // To be called about every 15 to 30 ms while something moves. true: there is still something to come.
    tick(now) {
      if (now > movedAt + QUIET_AFTER) return false;
      if (now + AHEAD < nextBeat) return true;
      const at = Math.max(now + 0.005, nextBeat), isSlow = busy > 5; nextBeat = (nextBeat > now - 1 ? Math.max(nextBeat, at - BEAT) : at) + BEAT; busy = Math.max(0, busy - 0.45);
      if (!wanted) return true;
      if (rangeNow >= 0 && rangeNow !== chordOf && now - rangeSince >= STAY && now - chordAt >= CHORDS_APART) { const hadBass = bassOf === rangeNow && now - bassAt < 2; chordOf = bassOf = rangeNow; chordAt = now; if (!hadBass) bassAt = now; CHORDS[rangeNow].forEach((note, index) => (index || !hadBass) && sing(note, at + index * 0.05, 0.3, rangeNow, { slow: 2.2, pan: (index - 1) * 0.6 })); }
      if (wanted.field === last || at - lastAt < BEAT * (isSlow ? 1.9 : 0.9)) return true;
      if (wanted.field === before && at - lastAt < 0.6) return true;                       // to and fro at the border of two colours is no trill
      const isNearby = Math.abs(wanted.field - last) <= 1; before = last; last = wanted.field; busy += 1;
      if (wanted.range !== bassOf && at - bassAt >= BASSES_APART) { bassOf = wanted.range; bassAt = at; sing(CHORDS[bassOf][0], at, 0.5, bassOf, { slow: 1.3 }); }
      sing(NOTES[last], at, isSlow ? 0.5 : isNearby || lastAt < 0 ? 0.85 : 0.7, wanted.range, { pan: side }); lastAt = at;
      return true;
    },
  };
}
// A small hall: noise that dies away and loses its brightness, always the same.
function hall(context) {
  const seconds = 2.2, length = Math.round(seconds * context.sampleRate), buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0, seed = 7; channel < 2; channel++) {
    const data = buffer.getChannelData(channel); let soft = 0;
    for (let at = 0; at < length; at++) { seed = (seed * 48271) % 2147483647; const age = at / length, noise = seed / 1073741824 - 1; soft += (noise - soft) * (0.5 * (1 - age) ** 2 + 0.03); data[at] = soft * (1 - age) ** 3 * Math.min(1, at / (0.012 * context.sampleRate)); }
  }
  return buffer;
}
// The live instrument. start() has to come from a press: browsers allow no sound before one, and this page wants none.
// characterOf(): which of the three is chosen now. It stops with the tab, and the sound device is let go when nothing has moved for a while.
export function createHearing({ ranges, characterOf }) {
  let context = null, instrument = null, character = "", timer = 0, volume = 0.6, idleSince = 0;
  const begin = () => { character = characterOf(); instrument = createInstrument(context, ranges, character, volume); };
  const run = () => { if (!timer) timer = setInterval(() => { if (instrument.tick(context.currentTime)) idleSince = 0; else if (!idleSince) idleSince = performance.now(); else if (performance.now() - idleSince > 5000) rest(); }, 25); };
  const rest = () => { clearInterval(timer); timer = idleSince = 0; if (context) context.suspend().catch(() => {}); };
  const hearing = {
    isOn: () => Boolean(context),
    start() {
      if (context) return;
      if (navigator.audioSession) navigator.audioSession.type = "ambient";           // iPhone: the silent switch silences it, and music that is playing goes on
      context = new AudioContext(); begin(); context.resume().catch(() => {});
    },
    stop() { clearInterval(timer); timer = idleSince = 0; if (context) context.close().catch(() => {}); context = instrument = null; },
    setVolume(value) { volume = value; if (instrument) instrument.setVolume(value); },
    // minutes and across: as in createInstrument. isTap: a tap answers even when the colour is the same as before.
    point(minutes, across, isTap = false) {
      if (!context || document.hidden) return;
      if (character !== characterOf()) { instrument.end(); begin(); }
      if (context.state !== "running") context.resume().catch(() => {});
      if (isTap) instrument.again(); instrument.move(minutes, across, context.currentTime); idleSince = 0; run();
    },
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden && context) rest(); });
  return hearing;
}

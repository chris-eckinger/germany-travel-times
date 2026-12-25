// "Hear the map": the travel time where the pointer or finger rests, struck on a harp so that it can be counted. Made in the browser: no sound files, no library,
// nothing is loaded or sent. How high a string is says only WHICH unit it stands for, never how long the trip is: people read a value badly from a pitch, but count up to
// five plucks well when they come about four a second. So there are at most five of a kind, a clear pause between the kinds, and a string is damped before it is struck again.
// The page loads this file only when the button has been pressed, and nothing sounds before that.
const STEP = 0.25, BETWEEN = 0.45, HOUR = 0.5;             // seconds from pluck to pluck, from one kind to the next, and of an hour in the version in fast motion
const REST = 0.3, DAMPED = 0.09, MOVED_ON = 0.1;           // seconds a pointer rests before it strikes; a string is damped so long before its next pluck; how quickly all falls silent when one moves on
// Strings of one D major chord, more than an octave apart. partials: strength of the overtones; many on the deep one, which a phone could not play otherwise.
const STRINGS = {
  deep: { note: 45, partials: [0.8, 0.9, 0.9, 0.85, 0.7, 0.5, 0.35, 0.25, 0.15, 0.1], loud: 1.35, fall: 1.9, room: 0.22, side: -0.3 },
  middle: { note: 62, partials: [1, 0.42, 0.2, 0.1, 0.05, 0.03], loud: 1.1, fall: 1.5, room: 0.2, side: 0 },
  high: { note: 78, partials: [1, 0.3, 0.1, 0.04], loud: 1, fall: 1.1, room: 0.2, side: 0.3 },
  start: { note: 57, partials: [1, 0.7, 0.5, 0.3, 0.15], loud: 0.95, fall: 0.5, room: 0.3, side: -0.2 },
  beat: { note: 62, partials: [1, 0.42, 0.2, 0.1, 0.05, 0.03], loud: 0.7, fall: 0.8, room: 0.2, side: 0 },
  far: { note: 33, partials: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1, 1, 0.9, 0.8, 0.7, 0.6, 0.45, 0.3, 0.2], loud: 1.35, fall: 2.4, room: 0.4, side: -0.3 },
  tick: { note: 90, partials: [1, 0.2], loud: 0.5, fall: 0.09, room: 0.1, side: 0.3 },
};
const FALLING = [57, 50, 45, 38, 33], FALLING_STEP = 0.11;  // over 24 hours: a quick run down to a very low string, which nobody takes for a count
const INTRO_STEP = 0.7;
const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

// The versions. unit: the time is rounded to so many minutes; say: how to count, in one sentence.
export const WAYS = {
  on: { unit: 15, small: ["quarter", "quarters"], say: "Add up the plucks: each deep one is 6 hours, each middle one 1 hour, each high one 15 minutes.", least: "8 minutes" },
  halves: { unit: 30, small: ["half", "halves"], say: "Add up the plucks: each deep one is 6 hours, each middle one 1 hour, a high one half an hour.", least: "15 minutes" },
  motion: { unit: 15, small: ["quarter", "quarters"], say: "First each deep pluck is 6 hours. Then a start pluck, which does not count, and a beat for every full hour. The high pluck is the arrival: halfway to the next beat is half an hour more.", least: "8 minutes", isMotion: true },
};
// What is struck for a time: { minutes: as rounded, kinds: [{ string, count, word }], strokes: [{ at, string, kind }] }, at in seconds. minutes: NaN is more than 24 hours.
export function planOf(minutes, way) {
  const { unit, small, isMotion } = WAYS[way], strokes = [], kinds = [];
  if (minutes !== minutes) return { minutes, kinds: [], strokes: FALLING.map((note, index) => ({ at: index * FALLING_STEP, string: "far", note, kind: -1, isShort: index < FALLING.length - 1 })) };
  const rounded = unit * Math.round(minutes / unit), sixes = Math.floor(rounded / 360), hours = Math.floor(rounded % 360 / 60), rest = rounded % 60 / unit; let at = 0;
  if (!rounded) return { minutes: 0, kinds: [], strokes: [{ at: 0, string: "tick", kind: -1 }] };
  const row = (string, count, word) => { if (!count) return; if (strokes.length) at += BETWEEN; kinds.push({ string, count, word }); for (let one = 0; one < count; one++) { if (one) at += STEP; strokes.push({ at, string, kind: kinds.length - 1 }); } };
  const plural = (count, [one, more]) => count + " " + (count === 1 ? one : more);
  row("deep", sixes, (sixes > 1 ? sixes + " × " : "") + "6 hours");
  if (!isMotion) { row("middle", hours, plural(hours, ["hour", "hours"])); row("high", rest, plural(rest, small)); return { minutes: rounded, kinds, strokes }; }
  const left = rounded % 360; if (strokes.length) at += BETWEEN;
  strokes.push({ at, string: "start", kind: -1 }); if (hours) kinds.push({ string: "beat", count: hours, word: plural(hours, ["hour", "hours"]) }); for (let one = 1; one <= hours; one++) strokes.push({ at: at + one * HOUR, string: "beat", kind: kinds.length - 1 });
  kinds.push({ string: "high", count: 1, word: rest ? plural(rest, small) + ", arrival" : "arrival" }); strokes.push({ at: at + left / 60 * HOUR, string: "high", kind: kinds.length - 1 });
  return { minutes: rounded, kinds, strokes };
}

// The strings one after the other, played once after the press: whoever has just heard them knows which one a single pluck is.
export function introOf(way) {
  const { small, isMotion } = WAYS[way], kinds = [["deep", "6 hours"], ...(isMotion ? [["start", "start"], ["beat", "1 hour"], ["high", "arrival"]] : [["middle", "1 hour"], ["high", "1 " + small[0]]])];
  return { isIntro: true, minutes: 0, kinds: kinds.map(([string, word]) => ({ string, count: 1, word })), strokes: kinds.map(([string], kind) => ({ at: kind * INTRO_STEP, string, kind })) };
}

// context: a running AudioContext, or an OfflineAudioContext for a recording.
export function createInstrument(context, volume = 0.6) {
  const out = context.createGain(), calm = context.createDynamicsCompressor(), near = context.createGain(), room = context.createGain(), echo = context.createConvolver(), waves = {};
  for (const [name, { partials }] of Object.entries(STRINGS)) waves[name] = context.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]));
  out.gain.value = volume; calm.threshold.value = -14; calm.ratio.value = 3; calm.attack.value = 0.005; calm.release.value = 0.2;
  echo.buffer = hall(context); near.connect(calm); room.connect(echo); echo.connect(calm); calm.connect(out); out.connect(context.destination);
  let sounding = [];
  // until: when the same string is struck again, or Infinity.
  function pluck({ string: name, note, isShort }, at, until, across) {
    const string = STRINGS[name], fall = isShort ? 0.3 : string.fall, tone = context.createGain(), hand = context.createGain(), filter = context.createBiquadFilter(), place = context.createStereoPanner(), wet = context.createGain(), voice = context.createOscillator();
    const own = pitch(note ?? string.note), end = Math.min(at + fall, until), peak = string.loud * 0.6, open = Math.min(9000, Math.max(2200, own * 5));
    voice.setPeriodicWave(waves[name]); voice.frequency.value = own; filter.type = "lowpass"; filter.Q.value = 0.3;
    filter.frequency.setValueAtTime(open * 1.6, at); filter.frequency.exponentialRampToValueAtTime(open, at + 0.1); filter.frequency.exponentialRampToValueAtTime(Math.max(400, open * 0.4), at + fall);
    tone.gain.setValueAtTime(0, at); tone.gain.linearRampToValueAtTime(peak, at + 0.006); tone.gain.exponentialRampToValueAtTime(peak * 0.001, at + fall + 0.006);
    hand.gain.setValueAtTime(1, at); if (until < at + fall) { hand.gain.setValueAtTime(1, Math.max(at, until - DAMPED)); hand.gain.linearRampToValueAtTime(0, until - 0.01); }
    wet.gain.value = string.room; place.pan.value = Math.max(-1, Math.min(1, across * 0.4 + string.side));
    voice.connect(tone); tone.connect(filter); filter.connect(hand); hand.connect(place); place.connect(near); place.connect(wet); wet.connect(room);
    voice.start(at); voice.stop(end + 0.05); const one = { voice, hand, at, end }; sounding.push(one); voice.onended = () => { place.disconnect(); wet.disconnect(); sounding = sounding.filter((other) => other !== one); };
  }
  return {
    setVolume(value) { out.gain.setTargetAtTime(value, context.currentTime, 0.05); },
    play({ strokes }, from, across = 0) { strokes.forEach((stroke, index) => { const next = strokes.find((other, later) => later > index && other.string === stroke.string && stroke.note === undefined); pluck(stroke, from + stroke.at, next ? from + next.at : Infinity, across); }); },
    // A hand on all strings: what sounds dies away, what has not begun never does.
    damp(now) { for (const { voice, hand, at } of sounding) { hand.gain.cancelScheduledValues(now); if (at > now) { hand.gain.setValueAtTime(0, now); voice.stop(now); } else { hand.gain.setValueAtTime(hand.gain.value, now); hand.gain.linearRampToValueAtTime(0, now + MOVED_ON); voice.stop(now + MOVED_ON + 0.02); } } },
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
// The live instrument. context: an AudioContext made in the press itself (main.js), because browsers allow no sound without one. The sound stops with the
// tab, and the sound device is let go when nothing has been struck for a while. onPlan(plan or null), onStroke(how many of its strokes have sounded): for the line that shows it.
// onQuiet: nothing has been struck for five seconds.
export function createHearing({ context, volume, way, onPlan, onStroke, onQuiet }) {
  const instrument = createInstrument(context, volume); let timer = 0, isOver = false, about = "", waits = null, playing = null, quietSince = 0;
  const now = () => context.currentTime, hush = () => { if (playing) instrument.damp(now()); playing = waits = null; };
  const rest = () => { clearInterval(timer); timer = 0; hush(); about = ""; if (!isOver) context.suspend().catch(() => { /* already closed */ }); };
  function strike({ minutes, across, plan = planOf(minutes, way) }) { hush(); const from = now() + 0.04; playing = { plan, from, said: 0 }; onPlan(plan); instrument.play(plan, from, across); }
  function turn() {
    if (waits && performance.now() >= waits.from && context.state === "running") strike(waits);
    if (playing) { const heard = now() - (context.outputLatency || 0) - playing.from, said = playing.plan.strokes.filter(({ at }) => at <= heard).length; if (said !== playing.said) onStroke(playing.said = said); if (heard > playing.plan.strokes[playing.plan.strokes.length - 1].at + 2.5) playing = null; }
    if (waits || playing) quietSince = 0; else if (!quietSince) quietSince = performance.now(); else if (performance.now() - quietSince > 5000) { rest(); onQuiet(); }
  }
  const watchTab = () => { if (document.hidden) rest(); };
  document.addEventListener("visibilitychange", watchTab);
  return {
    setVolume: instrument.setVolume,
    // Whether that is another version than before.
    setWay(next) { if (next === way) return false; way = next; hush(); about = ""; onPlan(null); return true; },
    stop() { rest(); isOver = true; document.removeEventListener("visibilitychange", watchTab); context.close().catch(() => { /* already closed */ }); },
    introduce() { if (isOver || document.hidden) return; about = ""; waits = { across: 0, isTap: true, plan: introOf(way), from: 0 }; quietSince = 0; if (!timer) timer = setInterval(turn, 20); },
    // tile and its time (null: none there, NaN: more than 24 hours); across: -1 left to 1 right. isTap: a tap or a key answers at once, and again for the same tile.
    point(tile, minutes, across, isTap = false) {
      if (isOver || document.hidden) return;
      const next = minutes === null ? "" : tile + " " + planOf(minutes, way).minutes, isNew = next !== about, began = playing ? now() - playing.from : Infinity;
      if (isTap ? !isNew && began < 0.6 : !isNew) return;                               // a tap may arrive a second time as the pointer it also is
      about = next; hush(); if (minutes === null) return;
      if (context.state !== "running") context.resume().catch(() => { /* the next move tries again */ });
      waits = { minutes, across, isTap, from: performance.now() + (isTap ? 0 : REST * 1000) }; quietSince = 0; if (!timer) timer = setInterval(turn, 20);
    },
    left() { if (waits && !waits.isTap) { waits = null; about = ""; } },    // the pointer has left the map before it rested (after a tap by finger it always does); what is being struck is finished
  };
}

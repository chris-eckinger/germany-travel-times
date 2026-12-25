// Can the travel time be told from the sound of "Hear the map" (web/hear.js) alone?
//     node checks/site/hear_count_check.js <served folder> [page in it]
// Every time from 0 to 24 hours is recorded in the browser, in each version. A listener that gets nothing but the recording finds the plucks (where the sound jumps up), says
// how high each one is, and counts by the sentence the page shows. Once as recorded, once as through a small phone (nothing below 400 Hz) with the noise of a room (rather low, on average at 3 % of the loudest moment).
// It also measures how clear the plucks stand apart. It says nothing about whether a person counts along with ease, nor whether it is pleasing. Chromium only.
const { chromium } = require("playwright"), path = require("path"), { serve, address } = require("./serve.js"), [folder, page = ""] = process.argv.slice(2), RATE = 22050;
let failures = 0, count = 0; const check = (name, isRight, detail = "") => { count++; if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
function throughPhone(sound) {
  let data = sound; for (let turn = 0; turn < 2; turn++) { const k = Math.exp(-2 * Math.PI * 400 / RATE), out = new Float32Array(data.length); for (let at = 1; at < data.length; at++) out[at] = k * (out[at - 1] + data[at] - data[at - 1]); data = out; }
  let most = 0; for (const value of data) most = Math.max(most, Math.abs(value)); const noise = new Float32Array(data.length); let seed = 11, soft = 0, sum = 0, loud = 0; for (let at = 0; at < noise.length; at++) { seed = seed * 48271 % 2147483647; soft += (seed / 1073741824 - 1 - soft) * 0.14; noise[at] = soft; sum += soft * soft; }
  loud = Math.sqrt(sum / noise.length); return data.map((value, at) => value + noise[at] / loud * most * 0.03);
}
// The plucks: { at, hertz, jump (decibels) }.
function listen(sound) {
  const hop = Math.round(RATE * 0.005), steps = Math.floor(sound.length / hop), level = new Float32Array(steps); let most = 0;
  for (let step = 0; step < steps; step++) { let sum = 0; for (let at = step * hop; at < (step + 1) * hop + hop && at < sound.length; at++) sum += (sound[at] - (sound[at - 1] || 0)) ** 2; level[step] = Math.sqrt(sum); most = Math.max(most, level[step]); }
  const found = [], mean = (from, to) => { let sum = 0, n = 0; for (let step = Math.max(0, from); step < Math.min(steps, to); step++) { sum += level[step] ** 2; n++; } return n ? Math.sqrt(sum / n) : 0; };
  const rise = (step) => mean(step, step + 6) / (mean(step - 6, step - 1) + most * 0.01);
  for (let step = 6; step < steps - 6; step++) {
    if (mean(step, step + 6) < most * 0.06 || rise(step) < 1.35 || (found.length && step - found[found.length - 1].step < 14)) continue;
    let best = step; for (let next = step; next < step + 8; next++) if (rise(next) > rise(best)) best = next;
    found.push({ step: best, at: best * hop / RATE, jump: 20 * Math.log10(rise(best)), hertz: heightOf(sound, best * hop + Math.round(RATE * 0.015), Math.round(RATE * 0.07), (best - 18) * hop) }); step = best + 8;
  }
  return found;
}
// How high: the shortest repetition of the wave, of what the pluck has added to the sound before it.
function heightOf(sound, from, length, before) {
  const spectrum = (start) => { const out = []; for (let hertz = 80; hertz < 3200; hertz += 6) { let a = 0, b = 0; for (let at = 0; at < length; at++) { const value = (sound[start + at] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * at / length)), turn = 2 * Math.PI * hertz * at / RATE; a += value * Math.cos(turn); b += value * Math.sin(turn); } out.push(Math.hypot(a, b)); } return out; };
  const after = spectrum(from), earlier = before > 0 ? spectrum(before) : after.map(() => 0), added = after.map((value, index) => Math.max(0, value - earlier[index])), at = (hertz) => { const index = Math.round((hertz - 80) / 6); return Math.max(added[index - 1] || 0, added[index] || 0, added[index + 1] || 0); }, most = Math.max(...added);
  let best = 0, bestHertz = 0; for (let hertz = 90; hertz < 1600; hertz *= 1.01) { let sum = 0, gaps = 0; for (let part = 1; part <= 8 && part * hertz < 3000; part++) { const strength = at(part * hertz) / most; sum += Math.sqrt(strength) / part ** 0.5; if (part > 1 && part < 5) gaps += Math.min(at((part - 0.5) * hertz) / most, 0.5); } const score = sum - gaps; if (score > best) { best = score; bestHertz = hertz; } }
  return bestHertz;
}
// What the page's sentence says, and no more: deep, middle, high; from the known sound of the three strings.
const kindOf = (hertz) => (hertz < 180 ? "deep" : hertz < 480 ? "middle" : hertz < 1100 ? "high" : "tick");
function tell(plucks, way) {
  const kinds = plucks.map(({ hertz }) => kindOf(hertz)), number = (kind) => kinds.filter((one) => one === kind).length;
  if (plucks.length > 3 && plucks[1].at - plucks[0].at < 0.17 && plucks[2].at - plucks[1].at < 0.17) return "over 24 h"; if (plucks.length === 1 && kinds[0] === "tick") return 0;
  if (way !== "motion") return number("deep") * 360 + number("middle") * 60 + number("high") * (way === "halves" ? 30 : 15);
  const deep = number("deep"), rest = plucks.slice(deep); if (rest.length <= 1) return deep * 360; return deep * 360 + 15 * Math.round((rest[rest.length - 1].at - rest[0].at) / 0.5 * 4);
}
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), tab = await browser.newPage(); await tab.goto(address + page + "manifest.json");
  const record = (minutes, way) => tab.evaluate(async ([minutes, way, rate, file]) => {
    const { createInstrument, planOf } = await import(file), plan = planOf(minutes < 0 ? NaN : minutes, way), last = plan.strokes[plan.strokes.length - 1].at, context = new OfflineAudioContext(1, Math.ceil((last + 0.8) * rate), rate);
    createInstrument(context).play(plan, 0.1); const data = (await context.startRendering()).getChannelData(0), bytes = new Uint8Array(data.buffer); let text = ""; for (let at = 0; at < bytes.length; at += 8192) text += String.fromCharCode(...bytes.subarray(at, at + 8192));
    return { sound: btoa(text), last, strokes: plan.strokes, minutes: plan.minutes === plan.minutes ? plan.minutes : "over 24 h", most: data.reduce((most, value) => Math.max(most, Math.abs(value)), 0) };
  }, [minutes, way, RATE, address + page + "hear.js"]);
  for (const [way, unit] of [["on", 15], ["halves", 30], ["motion", 15]]) {
    const times = [-1]; for (let minutes = 0; minutes <= 1440; minutes += unit) times.push(minutes); const wrong = { "as recorded": [], "through a small phone with noise": [] }; let weakest = 99, longest = 0, loudest = 0, usual = 0, closest = 9, row = 0;
    for (const minutes of times) {
      const { sound, last, strokes, minutes: rounded, most } = await record(minutes, way), bytes = Buffer.from(sound, "base64"), data = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      longest = Math.max(longest, last); loudest = Math.max(loudest, most); if (minutes === 150) usual = last;
      for (const [name, heard] of [["as recorded", data], ["through a small phone with noise", throughPhone(data)]]) { const plucks = listen(heard), told = tell(plucks, way); if (told !== rounded) wrong[name].push(`${rounded} told as ${told}: ${plucks.map(({ at, hertz }) => at.toFixed(2) + "/" + Math.round(hertz)).join(" ")}`); if (name === "as recorded" && minutes > 0) for (const { jump } of plucks) weakest = Math.min(weakest, jump); }
      if (minutes > 0) { for (let one = 1; one < strokes.length; one++) if (strokes[one].at > strokes[one - 1].at) closest = Math.min(closest, strokes[one].at - strokes[one - 1].at); for (const kind of ["deep", "middle", "beat", "high"]) row = Math.max(row, strokes.filter(({ string }) => string === kind).length); }
    }
    for (const [name, list] of Object.entries(wrong)) check(`${way}: every time told from the sound alone, ${name}`, !list.length, `${times.length - list.length} of ${times.length}${list.length ? "; " + list.slice(0, 4).join("; ") : ""}`);
    check(`${way}: at most five of a kind, the plucks clearly apart, nothing too loud`, row <= 5 && weakest > 3 && loudest < 0.95, `most of a kind ${row}, closest two ${closest.toFixed(3)} s apart, weakest pluck ${weakest.toFixed(1)} dB above what rings before it, loudest ${loudest.toFixed(2)}, last pluck of 2 h 30 after ${usual.toFixed(2)} s, of the longest after ${longest.toFixed(2)} s`);
  }
  await browser.close(); server.kill(); console.log(failures ? `FAILED: ${failures} of ${count}` : `PASSED: ${count} checks`); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("STOPPED " + error.message); process.exit(1); });

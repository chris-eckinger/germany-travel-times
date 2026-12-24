// Can a shade of the legend be taken for another one because of what lies around it?
// Model: the look of a colour is pushed away from its surroundings by a share k of the difference (CIELAB). In the legend the colour is seen on near-white.
// Asked for every shade and every surrounding shade: which legend shade does it look most like, and from which k on is that a wrong one?
// Usage: node surroundings.mjs <web folder>
import { pathToFileURL } from "node:url"; import path from "node:path";
const { COLOUR_LIST, FIELD_ENDS } = await import(pathToFileURL(path.resolve(process.argv[2], "combine.js")));
const parts = (c) => (c[0] === "#" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).slice(0, 3).map(Number));
const lab = (c) => { const [r, g, b] = parts(c).map((n) => { const v = n / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const all = COLOUR_LIST.map((c) => lab(c)), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const word = (m) => (m < 60 ? m + " min" : m % 60 ? Math.floor(m / 60) + "½ h" : m / 60 + " h"), name = (i) => (i >= FIELD_ENDS.length + 1 ? "> 24 h" : i === 0 ? "under " + word(FIELD_ENDS[0]) : word(FIELD_ENDS[i - 1]) + " to " + (FIELD_ENDS[i] ? word(FIELD_ENDS[i]) : "24 h"));
const white = lab("#fcfcfa"), push = (c, around, k) => c.map((v, i) => v + k * (v - around[i])), closest = (c, k) => { let best = 0, d = 1e9; all.forEach((o, i) => { const e = far(push(o, white, k), c); if (e < d) { d = e; best = i; } }); return best; };
console.log("Distance of each shade to the next one:"); for (let i = 0; i + 1 < all.length; i++) console.log("  " + name(i).padEnd(18) + COLOUR_LIST[i] + "  " + far(all[i], all[i + 1]).toFixed(0) + (all[i][0] !== undefined ? "   lightness " + all[i][0].toFixed(0) : ""));
for (const [what, reach] of [["surroundings at most two steps away in the legend (the usual case)", 2], ["any surroundings", 99]]) {
  console.log("\n" + what); const rows = [];
  all.forEach((c, t) => all.forEach((s, a) => { if (t === a || Math.abs(t - a) > reach) return; for (let k = 0.02; k <= 0.5; k += 0.01) { const r = closest(push(c, s, k), k); if (r !== t) { rows.push([k, t, a, r]); return; } } }));
  rows.sort((x, y) => x[0] - y[0]); for (const limit of [0.1, 0.2, 0.3]) console.log("  pushed by " + limit * 100 + "%: " + rows.filter((r) => r[0] <= limit + 1e-9).length + " pairs misread"); for (const [k, t, a, r] of rows.slice(0, 10)) console.log("  from " + Math.round(k * 100) + "%: " + name(t) + " amid " + name(a) + " looks like " + name(r)); }
// The tiles let the street map shine through (settings.hexagonOpacity), the legend shows the full colours. Which legend shade is nearest to what is really on the screen?
const { settings } = await import(pathToFileURL(path.resolve(process.argv[2], "settings.js"))).then((m) => (m.settings ? m : { settings: m.default }));
const through = (c, ground, o) => { const g = parts(ground); return "rgb(" + parts(c).map((v, i) => Math.round(v * o + g[i] * (1 - o))) + ")"; };
const grounds = { "open land": "#f2efe9", "forest": "#d3e0c4", "water": "#a9c8dd", "town": "#e2ddd6" };
for (const o of [settings.hexagonOpacity, 0.8]) { console.log("\nTiles at " + Math.round(o * 100) + "%:");
  for (const [legendKind, legend] of [["legend at full strength (as now)", all], ["legend as on the map", COLOUR_LIST.map((c) => lab(through(c, grounds["open land"], o)))]]) for (const k of [0, 0.1, 0.2]) {
    const near = (c) => { let best = 0, d = 1e9; legend.forEach((l, i) => { const e = far(push(l, white, k), c); if (e < d) { d = e; best = i; } }); return best; };
    let wrong = 0, shorter = 0, n = 0; const seen = new Set();
    for (const [ground, g] of Object.entries(grounds)) { const shown = COLOUR_LIST.map((c) => lab(through(c, g, o))); shown.forEach((c, t) => shown.forEach((a, i) => { if (Math.abs(t - i) > 1) return; n++; const r = near(push(c, a, k)); if (r !== t) { wrong++; if (r < t) shorter++; if (k === 0 && i === t) seen.add(name(t) + " on " + ground + " → " + name(r)); } })); }
    console.log("  " + legendKind + ", push " + k * 100 + "%: " + wrong + " of " + n + " misread, " + shorter + " as shorter"); if (k === 0) for (const line of seen) console.log("      " + line); } }

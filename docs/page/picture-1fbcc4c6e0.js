// The map as a picture that can be read on its own, like the finding charts of astronomers: what it shows, from where, for which day,
// the colours with their times, sources and address. It shows the places the way the map does, by number and name; nothing is hidden in the file.
import { borderText, rangeLabel } from "./combine-1fbcc4c6e0.js?v=1fbcc4c6e0";
const FONT = (weight, size) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
// The map's own canvas, copied at the moment it has been drawn (its content is gone afterwards).
// Without the mark of the tile that happens to be chosen, and without the rings unless they carry the names for others (isRinged).
async function copyOfMap(map, isRinged) {
  const hidden = ["selection-halo", "selection-line", ...(isRinged ? [] : ["place-dots"])].filter((name) => map.getLayer(name) && map.getLayoutProperty(name, "visibility") !== "none");
  for (const name of hidden) map.setLayoutProperty(name, "visibility", "none");
  try { return await new Promise((resolve) => { map.once("render", () => { const from = map.getCanvas(), to = document.createElement("canvas"); to.width = from.width; to.height = from.height; to.getContext("2d").drawImage(from, 0, 0); resolve(to); }); map.triggerRepaint(); }); }
  finally { for (const name of hidden) map.setLayoutProperty(name, "visibility", "visible"); }
}
// A long word without a gap, the address of a licence, goes on in the next line instead of over the edge.
function linesOf(context, text, width) {
  const parts = text.split(" ").flatMap((word) => { const found = []; while (word.length > 1 && context.measureText(word).width > width) { let end = word.length - 1; while (end > 1 && context.measureText(word.slice(0, end)).width > width) end--; const cut = word.lastIndexOf("/", end - 1) + 1; if (cut > end / 2) end = cut; found.push(word.slice(0, end)); word = word.slice(end); } return [...found, word]; });
  const lines = [""]; for (const word of parts) { const longer = lines[lines.length - 1] ? lines[lines.length - 1] + " " + word : word; if (lines[lines.length - 1] && context.measureText(longer).width > width) lines.push(word); else lines[lines.length - 1] = longer; } return lines;
}
// places: [{ latitude, longitude, name }]; ranges: [{ label, colours, borders }], or one scale like that of "Best areas in detail": { label, colours, widths, times: [{ at, text }], opacity }, at: share of its length; title, lines (under the title) and credits: text;
// tileStrength: how strongly the tiles cover the map. The scale shows the same strength, else dark tiles look a step quicker than they are.
export async function makePicture({ map, places, title, lines, ranges, credits, tileStrength = 1, isRinged = false }) {
  const picture = await copyOfMap(map, isRinged), width = map.getCanvas().clientWidth, height = map.getCanvas().clientHeight, scale = picture.width / width, edge = 14, inner = width - 2 * edge;
  const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
  context.font = FONT(700, 18); const titleLines = linesOf(context, title, inner);
  context.font = FONT(400, 12.5); const under = lines.flatMap((line) => linesOf(context, line, inner));
  context.font = FONT(400, 10.5); const creditLines = credits.flatMap((line) => linesOf(context, line, inner));
  const head = 12 + titleLines.length * 23 + under.length * 17 + 8, foot = 12 + 48 + creditLines.length * 14 + 8;
  canvas.width = picture.width; canvas.height = Math.round((head + height + foot) * scale); context.scale(scale, scale);
  context.fillStyle = "#fff"; context.fillRect(0, 0, width, head + height + foot); context.drawImage(picture, 0, head, width, height);
  context.textBaseline = "alphabetic"; context.fillStyle = "#1c1c1c"; let at = 12;
  context.font = FONT(700, 18); for (const line of titleLines) context.fillText(line, edge, (at += 23) - 6);
  context.font = FONT(400, 12.5); context.fillStyle = "#444"; for (const line of under) context.fillText(line, edge, (at += 17) - 4);
  // the places
  context.save(); context.beginPath(); context.rect(0, head, width, height); context.clip(); const many = places.length > 12;
  if (!isRinged) places.forEach((place, number) => {
    const spot = map.project([place.longitude, place.latitude]), x = spot.x, y = spot.y + head + 25 * places.slice(0, number).filter((one) => one.latitude === place.latitude && one.longitude === place.longitude).length;      // several places of one tile stand below each other
    if (many) { context.beginPath(); context.arc(x, y, 4, 0, 7); context.fillStyle = "#000"; context.fill(); context.lineWidth = 2; context.strokeStyle = "#fff"; context.stroke(); return; }
    // number and name on one white plate in the middle of the place: it lies over the name the background map writes there, so that no name stands twice
    if (x < 0 || x > width || spot.y < 0 || spot.y > height) return;
    context.font = FONT(700, 12.5); const name = place.name.length > 24 ? place.name.slice(0, 22).trim() + "\u2026" : place.name, numbered = places.length > 1, wide = context.measureText(name).width + (numbered ? 32 : 20), left = Math.max(3, Math.min(width - wide - 3, x - wide / 2));
    context.beginPath(); context.roundRect(left, y - 11, wide, 22, 11); context.fillStyle = "#fff"; context.fill(); context.lineWidth = 1.5; context.strokeStyle = "#000"; context.stroke();
    context.textAlign = "left"; context.fillStyle = "#000"; context.fillText(name, left + (numbered ? 23 : 10), y + 4.5); if (!numbered) return;      // a "1" alone only makes people ask for a "2"
    context.beginPath(); context.arc(left + 11, y, 8, 0, 7); context.fill(); context.textAlign = "center"; context.fillStyle = "#fff"; context.font = FONT(700, 10.5); context.fillText(String(number + 1), left + 11, y + 4);
  });
  context.restore();
  // the scale
  const gap = 6, fields = ranges.reduce((sum, range) => sum + Math.max(2, range.colours.length), 0), field = Math.min(26, (inner - gap * (ranges.length - 1)) / fields); let x = edge; const top = head + height + 12;
  for (const range of ranges) {
    if (range.widths) {
      const long = Math.min(inner, 380), all = range.widths.reduce((sum, one) => sum + one, 0); let from = x;
      context.fillStyle = "#1c1c1c"; context.font = FONT(400, 10.5); context.textAlign = "left"; context.fillText(range.label, x, top + 9, inner);
      context.fillStyle = "#e8e7e3"; context.fillRect(x, top + 14, long, 12); context.globalAlpha = range.opacity;                        // as the colours look on the map
      range.colours.forEach((colour, number) => { const wide = long * range.widths[number] / all; context.fillStyle = colour; context.fillRect(from, top + 14, wide, 12); from += wide; });
      context.globalAlpha = 1; context.fillStyle = "#555"; range.times.forEach(({ at, text }) => { context.textAlign = at ? "center" : "left"; context.fillText(text, x + at * long, top + 38); }); continue;
    }
    const wide = field * Math.max(2, range.colours.length), step = wide / range.colours.length; context.fillStyle = "#1c1c1c"; context.font = FONT(400, 10.5); context.textAlign = "left"; context.fillText(rangeLabel(range), x, top + 9, wide + 1);
    context.fillStyle = "#e8e7e3"; context.fillRect(x, top + 14, wide, 12); context.globalAlpha = tileStrength;
    range.colours.forEach((colour, number) => { context.fillStyle = colour; context.fillRect(x + number * step, top + 14, step, 12); }); context.globalAlpha = 1;
    context.fillStyle = "#555"; context.textAlign = "center"; range.borders.forEach((border, number) => context.fillText(borderText(border), x + (number + 1) * step, top + 38)); x += wide + gap;
  }
  context.textAlign = "left"; context.fillStyle = "#666"; context.font = FONT(400, 10.5); creditLines.forEach((line, number) => context.fillText(line, edge, top + 48 + 11 + number * 14));
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png"));
}
// On a phone the device's own share menu, elsewhere a download.
export async function handOver(blob, name) {
  const file = new File([blob], name, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (error) { if (error.name === "AbortError") return; } }
  const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

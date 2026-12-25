// "Poster or 3D print": the visitor's own map as a poster (PDF or picture), as a file for a 3D printer, or as a paper ring. Loaded when somebody asks for it, not before.
// A frame on the map shows what goes along; the times inside it are those the map shows. Everything is made in the browser, nothing is sent.
import { makeRelief, stlOf } from "./relief-e6aa7017bf.js?v=e6aa7017bf";

const FONT = (weight, size) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
const WIDE = 3, HIGH = 4;                                        // the frame
const DOTS = 250 / 25.4;                                         // dots of the poster per millimetre: A3 with 12 million, as much as phones allow
const INK = "#1c1c1c", SOFT = "#5c5a55", EMPTY = "#eeede8";
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

// page: { map, bring(points): loads what tileAt needs there; tileAt(latitude, longitude): a number, -1 without a tile; timeAt(latitude, longitude, tile): minutes, NaN (more than 24 h), undefined (no tile, or left out by a filter), null (not known yet); isComplete(); problem(): why it cannot be done now, or "";
//   words(): { title, lines, places: [{ latitude, longitude, name }], colours: [quickest first, "more than 24 h" last], ends: [minutes], ranges, noColour, address, made, sources }; towns(): [{ name, latitude, longitude, isCity }]; mapNames(): [{ name, latitude, longitude, order }], the most important first; borders(): lines of [longitude, latitude] }
let isOpen = false;
export function openTakeaway(page) {
  if (isOpen) return; isOpen = true;
  const holder = page.map.getContainer(), frame = document.createElement("div"), box = document.createElement("div"); frame.id = "takeFrame"; box.id = "takeBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Poster or 3D print");
  box.innerHTML = '<button type="button" id="takeClose" class="quiet" aria-label="Close">×</button><div>Move the map until the frame shows what you want to take along.</div>' +
    '<div class="takeButtons"><button type="button" data-kind="poster">Poster (PDF)</button> <button type="button" data-kind="picture">Large picture</button> <button type="button" data-kind="relief">3D print (STL)</button> <button type="button" data-kind="ring">Paper ring</button></div><div id="takeNote" class="note" role="status"></div>';
  document.body.classList.add("takesAway"); holder.append(frame, box);
  const note = box.querySelector("#takeNote"), buttons = [...box.querySelectorAll("[data-kind]")]; let isMaking = false, said = "";
  const place = () => { const across = holder.clientWidth, down = holder.clientHeight - box.offsetHeight - 30, height = Math.max(120, Math.min(down, (across - 24) * HIGH / WIDE)), width = height * WIDE / HIGH; Object.assign(frame.style, { left: (across - width) / 2 + "px", top: 10 + (down - height) / 2 + "px", width: width + "px", height: height + "px" }); };
  const show = () => { if (isMaking) return; const why = page.problem() || (page.isComplete() ? "" : "Still calculating. The buttons work as soon as the map is finished."); for (const one of buttons) one.disabled = Boolean(why); const text = why || said; if (note.textContent !== text) note.textContent = text; };
  const watch = setInterval(show, 400), onMove = () => { said = ""; };
  const close = () => { clearInterval(watch); removeEventListener("resize", place); removeEventListener("keydown", onKey, true); page.map.off("movestart", onMove); frame.remove(); box.remove(); document.body.classList.remove("takesAway"); isOpen = false; page.onClose(); };
  const onKey = (event) => { if (event.key === "Escape") { event.stopPropagation(); close(); } };
  addEventListener("resize", place); addEventListener("keydown", onKey, true); page.map.on("movestart", onMove); box.querySelector("#takeClose").onclick = close; place(); show(); place(); box.querySelector("#takeClose").focus({ preventScroll: true });
  for (const button of buttons) button.onclick = async () => {
    isMaking = true; for (const one of buttons) one.disabled = true; note.textContent = "Making it… this can take a few seconds."; await new Promise((resolve) => setTimeout(resolve, 60));
    try {
      const left = parseFloat(frame.style.left), top = parseFloat(frame.style.top), first = page.map.unproject([left, top]), last = page.map.unproject([left + frame.offsetWidth, top + frame.offsetHeight]);
      const area = areaOf(first, last), points = []; for (let row = 0; row <= 40; row++) for (let column = 0; column <= 30; column++) points.push(area.at(column / 30, row / 40)); await page.bring(points);      // a phone loads the names of the tiles only when they are asked for
      // What a filter needs may only be asked for now: some more tries before it says that something is missing.
      for (let tries = 0; ; tries++) try { said = await MAKERS[button.dataset.kind](page, area, { ...await page.words(), known: new Map() }); break; } catch (error) { if (!error.isMissing || tries >= 8) throw error; await new Promise((resolve) => setTimeout(resolve, 1000)); }
    } catch (error) { console.error(error); said = error.isForVisitor ? error.message : "That did not work here."; }
    isMaking = false; show();
  };
}
const missing = () => Object.assign(sorry("Some times are still missing. Wait until the map is finished."), { isMissing: true });
const sorry = (text) => Object.assign(new Error(text), { isForVisitor: true });

// The area in the map's own projection: x and y from 0 to 1, from the upper left.
const heightOf = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)), latitudeOf = (height) => Math.atan(Math.exp(height)) * 360 / Math.PI - 90;
function areaOf(first, last) {
  const north = heightOf(first.lat), south = heightOf(last.lat), west = first.lng, east = last.lng;
  const at = (x, y) => [latitudeOf(north + (south - north) * y), west + (east - west) * x];
  return { at, xOf: (longitude) => (longitude - west) / (east - west), yOf: (latitude) => (heightOf(latitude) - north) / (south - north), kilometres: (east - west) * 111.32 * Math.cos(at(0, 0.5)[0] * Math.PI / 180) };
}
// The number of the colour (0: quickest); -1: no colour there. A time still missing stops everything: nothing leaves the page half finished.
const SEAM = [[0.0011, 0], [-0.0011, 0], [0, 0.0017], [0, -0.0017]];        // between small and large tiles are slits of some metres: what stands 120 m beside them counts
function tileAt(page, latitude, longitude) { let tile = page.tileAt(latitude, longitude); for (let side = 0; !(tile >= 0) && side < SEAM.length; side++) tile = page.tileAt(latitude + SEAM[side][0], longitude + SEAM[side][1]); return tile; }
const timeAt = (page, latitude, longitude) => page.timeAt(latitude, longitude, tileAt(page, latitude, longitude));
function colourNumber(page, words, latitude, longitude) {
  const tile = tileAt(page, latitude, longitude); if (tile >= 0 && words.known.has(tile)) return words.known.get(tile);
  const number = numberOf(words, page.timeAt(latitude, longitude, tile)); if (tile >= 0) words.known.set(tile, number); return number;
}
function numberOf(words, time) {
  if (time === undefined) return -1; if (time === null) throw missing();
  if (time !== time) return words.colours.length - 1; let number = 0; while (number < words.ends.length && time >= words.ends[number]) number++; return number;
}

// ---------------------------------------------------------------- 3D print
const CELL = 0.5, ACROSS = 225, DOWN = 300;                      // 112.5 x 150 mm
async function relief(page, area, words) {
  const numbers = new Int16Array(ACROSS * DOWN); let coloured = 0;
  for (let row = 0; row < DOWN; row++) { for (let column = 0; column < ACROSS; column++) { const number = colourNumber(page, words, ...area.at((column + 0.5) / ACROSS, (row + 0.5) / DOWN)); numbers[row * ACROSS + column] = number; if (number >= 0) coloured++; } if (row % 25 === 24) await pause(); }
  if (!coloured) throw sorry("There is no colour in the frame.");
  const inside = words.places.map((place) => ({ x: area.xOf(place.longitude), y: area.yOf(place.latitude) })).filter(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1);
  const steps = numbers.reduce((most, one) => Math.max(most, one), 0) + 1, made = makeRelief({ numbers, across: ACROSS, down: DOWN, steps, pegs: inside }), names = words.places.map((place) => place.name), times = timesOf(words);
  const millimetres = (value) => value.toFixed(1) + " mm", text = [
    words.title, "", ...words.lines, "",
    `The model: ${millimetres(ACROSS * CELL)} x ${millimetres(DOWN * CELL)}, ${millimetres(made.top)} high; one millimetre is about ${(area.kilometres / (ACROSS * CELL)).toFixed(area.kilometres > 200 ? 1 : 2)} km. The file is in millimetres.`,
    "The higher, the shorter the trip. The cut corner is the north-west." + (inside.length ? ` The ${inside.length > 1 ? "round pegs mark the places" : "round peg marks the place"} (roughly): ${names.length > 12 ? names.length + " places" : names.join(", ")}.` : ""), "",
    "Each colour of the map is one step. For colours, change the filament at these heights:",
    `  0 to ${millimetres(made.heightOf(-1))}: the plate (${words.noColour})`,
    ...words.colours.slice(0, steps).map((colour, number) => ({ colour: "#" + inkOf(colour).map((one) => one.toString(16).padStart(2, "0")).join(""), number })).reverse().map(({ colour, number }) => `  up to ${millimetres(made.heightOf(number))}: ${times[number]}, colour ${colour}`), "",
    "Printing: lying flat as it is, no supports, layers of 0.2 mm (all heights are multiples of it). Areas narrower than 1.5 mm were left out.", "",
    ...creditsOf(words), "", "Please keep this text with the file and with the printed model: the licences of the timetables ask for their names."].join("\r\n");
  handOver(await zipOf([["travel-times.stl", stlOf(made.triangles, CELL, words.title)], ["read-me.txt", new TextEncoder().encode("\ufeff" + text)]]), "travel-times-3d.zip", "application/zip");
  return "Saved: a ZIP file with the 3D model and a text with heights, colours and sources.";
}
const inkOf = (colour) => (colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\d+/g).slice(0, 3).map(Number));
function timesOf(words) {
  const name = (minutes) => (minutes < 60 ? minutes + " min" : minutes % 60 ? Math.floor(minutes / 60) + " h " + minutes % 60 : minutes / 60 + " h");
  return words.colours.map((colour, number) => (number === words.colours.length - 1 ? "more than 24 h" : number ? (number < words.ends.length ? name(words.ends[number - 1]) + " to " + name(words.ends[number]) : name(words.ends[number - 1]) + " to 24 h") : "under " + name(words.ends[0])));
}
const creditsOf = (words) => ["Estimates from published timetables; made on " + words.made + " with " + words.address, "Map data © OpenStreetMap contributors (openstreetmap.org/copyright), OpenFreeMap © OpenMapTiles", words.sources];

// ---------------------------------------------------------------- poster
function linesOf(pen, text, width) { const lines = [""]; for (const word of text.split(" ")) { const now = lines[lines.length - 1], longer = now ? now + " " + word : word; if (now && pen.measureText(longer).width > width) lines.push(word); else lines[lines.length - 1] = longer; } return lines; }
function sheetOf(wide, high, dots) { const canvas = document.createElement("canvas"), pen = canvas.getContext("2d"); canvas.width = Math.round(wide * dots); canvas.height = Math.round(high * dots); pen.scale(dots, dots); pen.fillStyle = "#fff"; pen.fillRect(0, 0, wide, high); return { canvas, pen }; }
async function drawPoster(page, area, words) {
  const { canvas, pen } = sheetOf(297, 420, DOTS), left = 18, wide = 261, high = wide * HIGH / WIDE; let y = 15;
  pen.fillStyle = INK; pen.textBaseline = "alphabetic"; let size = 11; pen.font = FONT(700, size); while (size > 7 && linesOf(pen, words.title, wide).length > 1) pen.font = FONT(700, size -= 0.5);
  for (const line of linesOf(pen, words.title, wide).slice(0, 3)) pen.fillText(line, left, y += size * (y > 15 ? 1.15 : 0.8));
  pen.font = FONT(400, 3.9); pen.fillStyle = SOFT; y += 1.5; for (const line of words.lines.flatMap((one) => linesOf(pen, one, wide))) pen.fillText(line, left, y += 5.2);
  const top = y + 5, bottom = 420 - 12;
  // legend and credits first, to know how much height is left for the map
  pen.font = FONT(400, 2.5); let small = 2.5, credits; do { pen.font = FONT(400, small); credits = creditsOf(words).flatMap((one) => linesOf(pen, one, wide)); } while (credits.length * small * 1.3 > 24 && (small -= 0.1) > 1.5);
  const foot = 17 + credits.length * small * 1.3, scale = Math.min(1, (bottom - foot - top) / high), mapWide = wide * scale, mapHigh = high * scale, mapLeft = left + (wide - mapWide) / 2;
  // the colours: every sixth dot is asked, and where the neighbours differ every second one
  const COARSE = 6, FINE = 2, dotsWide = Math.floor(mapWide * DOTS / COARSE) * COARSE, dotsHigh = Math.floor(mapHigh * DOTS / COARSE) * COARSE, columns = dotsWide / COARSE, rows = dotsHigh / COARSE, coarse = new Int8Array((columns + 2) * (rows + 2)).fill(-2), started = performance.now();
  const ask = (x, y) => colourNumber(page, words, ...area.at(x / dotsWide, y / dotsHigh));
  for (let row = 0; row < rows; row++) { for (let column = 0; column < columns; column++) coarse[(row + 1) * (columns + 2) + column + 1] = ask((column + 0.5) * COARSE, (row + 0.5) * COARSE); if (row % 20 === 19) await pause(); }
  if (coarse.every((one) => one < 0)) throw sorry("There is no colour in the frame.");
  const inks = words.colours.map(inkOf), none = [1, 3, 5].map((at) => parseInt(EMPTY.slice(at, at + 2), 16)), image = pen.createImageData(dotsWide, dotsHigh), data = image.data;
  const fill = (x0, y0, side, number) => { const [red, green, blue] = number < 0 ? none : inks[number]; for (let y = y0; y < y0 + side; y++) for (let x = x0, at = 4 * (y * dotsWide + x0); x < x0 + side; x++, at += 4) { data[at] = red; data[at + 1] = green; data[at + 2] = blue; data[at + 3] = 255; } };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = (row + 1) * (columns + 2) + column + 1, number = coarse[at]; let isEven = true; for (const step of [-1, 1, -columns - 2, columns + 2, -columns - 3, -columns - 1, columns + 1, columns + 3]) if (coarse[at + step] !== -2 && coarse[at + step] !== number) isEven = false;
      if (isEven) fill(column * COARSE, row * COARSE, COARSE, number); else for (let y = 0; y < COARSE; y += FINE) for (let x = 0; x < COARSE; x += FINE) fill(column * COARSE + x, row * COARSE + y, FINE, ask(column * COARSE + x + FINE / 2, row * COARSE + y + FINE / 2));
    }
    if (row % 20 === 19) await pause();
  }
  pen.putImageData(image, Math.round(mapLeft * DOTS), Math.round(top * DOTS));
  const shownWide = dotsWide / DOTS, shownHigh = dotsHigh / DOTS, spot = (latitude, longitude) => [mapLeft + area.xOf(longitude) * shownWide, top + area.yOf(latitude) * shownHigh];
  pen.save(); pen.beginPath(); pen.rect(mapLeft, top, shownWide, shownHigh); pen.clip();
  pen.strokeStyle = "rgba(0, 0, 0, 0.6)"; pen.lineWidth = 0.35; pen.lineJoin = "round"; for (const line of page.borders()) { pen.beginPath(); line.forEach(([longitude, latitude], number) => (number ? pen.lineTo(...spot(latitude, longitude)) : pen.moveTo(...spot(latitude, longitude)))); pen.stroke(); }
  const taken = [], isFree = (box) => box[0] > mapLeft + 1 && box[2] < mapLeft + shownWide - 1 && box[1] > top + 1 && box[3] < top + shownHigh - 1 && !taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1]);
  const marks = words.places.map((place, number) => ({ ...place, number: number + 1, spot: spot(place.latitude, place.longitude) })).filter(({ spot: [x, y] }) => x > mapLeft && x < mapLeft + shownWide && y > top && y < top + shownHigh), many = words.places.length > 12;
  for (const mark of marks) taken.push([mark.spot[0] - 2.4, mark.spot[1] - 2.4, mark.spot[0] + 2.4, mark.spot[1] + 2.4]);
  const halo = (text, x, y) => { pen.lineJoin = "round"; pen.strokeStyle = "rgba(255, 255, 255, 0.9)"; pen.lineWidth = 0.9; pen.strokeText(text, x, y); pen.fillStyle = INK; pen.fillText(text, x, y); };
  const nameBeside = ([x, y], text, size, weight, away) => { pen.font = FONT(weight, size); const long = pen.measureText(text).width; for (const from of [x + away, x - away - long]) { const box = [from - 0.8, y - size * 0.6, from + long + 0.8, y + size * 0.6]; if (isFree(box)) { taken.push(box); halo(text, from, y + size * 0.35); return true; } } return false; };
  const namedAsPlace = new Set(); if (!many) for (const mark of marks) { const name = (words.places.length > 1 ? mark.number + " " : "") + mark.name; if (nameBeside(mark.spot, name.length > 34 ? name.slice(0, 32).trim() + "…" : name, 6, 700, 3.4)) namedAsPlace.add(mark.name); }
  let named = 0; const most = 60;
  const onMap = page.mapNames(), names = onMap.length > 5 ? onMap : (await page.towns()).filter((town) => town.isCity || area.kilometres < 250);
  for (const town of names) {
    if (named >= most) break; if ([...namedAsPlace].some((name) => name.startsWith(town.name))) continue;
    const at = spot(town.latitude, town.longitude); if (!isFree([at[0] - 4, at[1] - 3, at[0] + 4, at[1] + 3])) continue;
    if (!nameBeside(at, town.name, 4.2, 500, 1.6)) continue; named++; pen.beginPath(); pen.arc(...at, 0.7, 0, 7); pen.fillStyle = INK; pen.fill(); pen.strokeStyle = "#fff"; pen.lineWidth = 0.3; pen.stroke();
  }
  for (const { spot: [x, y] } of marks) { pen.beginPath(); pen.arc(x, y, many ? 1.4 : 2.2, 0, 7); pen.fillStyle = "#000"; pen.fill(); pen.strokeStyle = "#fff"; pen.lineWidth = 0.7; pen.stroke(); }
  pen.restore(); pen.strokeStyle = "#999"; pen.lineWidth = 0.2; pen.strokeRect(mapLeft, top, shownWide, shownHigh);
  // the scale, as in the legend of the page
  const at = top + shownHigh + 5, count = words.ranges.reduce((sum, range) => sum + range.colours.length, 0), gap = 2, field = (wide * 0.72 - gap * (words.ranges.length - 1)) / count; let x = left; pen.textAlign = "left";
  for (const range of words.ranges) {
    pen.fillStyle = INK; pen.font = FONT(500, 3); pen.fillText(range.label, x, at + 2, Math.max(field * range.colours.length, 12));
    range.colours.forEach((colour, number) => { pen.fillStyle = colour; pen.fillRect(x + number * field, at + 3.2, field + 0.05, 4); }); pen.fillStyle = SOFT; pen.font = FONT(400, 2.7); pen.textAlign = "center"; range.borders.forEach((border, number) => pen.fillText(String(border < 60 ? border : border / 60), x + (number + 1) * field, at + 10.3)); pen.textAlign = "left"; x += field * range.colours.length + gap;
  }
  pen.fillStyle = EMPTY; pen.fillRect(x + 1, at + 3.2, 6, 4); pen.fillStyle = SOFT; pen.font = FONT(400, 2.5); linesOf(pen, words.noColour, left + wide - x - 9).slice(0, 3).forEach((line, number) => pen.fillText(line, x + 9, at + 4.6 + number * 3.1));
  pen.font = FONT(400, small); credits.forEach((line, number) => pen.fillText(line, left, at + 15 + number * small * 1.3));
  return canvas;
}
const blobOf = (canvas, type, quality) => new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), type, quality));
async function poster(page, area, words) { handOver(await pdfOf(await drawPoster(page, area, words), 297, 420), "travel-times-poster.pdf", "application/pdf"); return "Saved: a poster for A3. It can be printed on A4 or A2 as well."; }
async function picture(page, area, words) { handOver(await blobOf(await drawPoster(page, area, words), "image/png"), "travel-times-poster.png", "image/png"); return "Saved: the poster as a picture."; }

// ---------------------------------------------------------------- paper ring: two strips of A4, glued with the print inside; every city in its true direction, higher when the trip is longer
async function ring(page, area, words) {
  if (words.places.length !== 1) throw sorry("The paper ring needs a map with one place.");
  const [home] = words.places, HOURS = [2, 3, 4, 6, 8, 12, 16, 24], cities = [];
  for (const town of await page.towns()) {
    const x = area.xOf(town.longitude), y = area.yOf(town.latitude); if (x < 0 || x > 1 || y < 0 || y > 1) continue;
    const time = timeAt(page, town.latitude, town.longitude); if (time === null) throw missing(); if (time === undefined || time !== time) continue;
    const north = town.latitude - home.latitude, east = (town.longitude - home.longitude) * Math.cos((town.latitude + home.latitude) * Math.PI / 360); if (Math.hypot(north, east) * 111.2 < Math.max(3, area.kilometres / 60)) continue;
    cities.push({ ...town, time, turn: (Math.atan2(east, north) * 180 / Math.PI + 360) % 360 });
  }
  if (cities.length < 5) throw sorry("Too few towns with a time in the frame. Zoom out a little.");
  const sorted = cities.filter((one) => one.isCity).map((one) => one.time).sort((a, b) => a - b), reach = sorted.length ? sorted[Math.floor(sorted.length * 0.9)] / 60 : 2, most = HOURS.find((one) => one >= reach) || 24, { canvas, pen } = sheetOf(297, 210, 300 / 25.4), wide = 270, tall = 76, left = 9;
  pen.fillStyle = INK; pen.font = FONT(700, 6); pen.fillText("What lies around " + words.places[0].name, left, 13, wide); pen.fillStyle = SOFT; pen.font = FONT(400, 3.1);
  pen.fillText("Cut out both strips and glue them to a ring with the print inside. Turn N to the north. Look in any direction: the higher a town stands, the longer the trip.", left, 18.5, 279); pen.fillText(words.lines[0], left, 23, 279);
  [300, 120].forEach((from, part) => {
    const top = 27 + part * (tall + 6); for (let hour = 0; hour < 4; hour++) { pen.fillStyle = hour % 2 ? "#f1f0eb" : "#fff"; pen.fillRect(left, top + tall - (hour + 1) * tall / 4, wide, tall / 4); pen.fillStyle = SOFT; pen.font = FONT(400, 2.5); const hours = (hour + 1) * most / 4; pen.fillText(hours % 1 ? hours * 60 + " min" : hours + " h", left + 1, top + tall - (hour + 1) * tall / 4 + 3); }
    pen.strokeStyle = "#000"; pen.lineWidth = 0.3; pen.strokeRect(left, top, wide, tall); pen.setLineDash([1, 1]); pen.strokeStyle = "#999"; pen.strokeRect(left + wide, top, 9, tall); pen.setLineDash([]); pen.save(); pen.translate(left + wide + 5.4, top + tall / 2); pen.rotate(-Math.PI / 2); pen.textAlign = "center"; pen.fillStyle = SOFT; pen.fillText("glue", 0, 0); pen.restore();
    pen.textAlign = "center"; pen.fillStyle = INK; pen.font = FONT(700, 5); [["NW", 315], ["N", 360], ["NE", 405], ["E", 450], ["SE", 135], ["S", 180], ["SW", 225], ["W", 270]].forEach(([name, turn]) => { if (turn >= from && turn < from + 180) pen.fillText(name, left + (turn - from) / 180 * wide, top + tall - 2.5); }); pen.textAlign = "left";
    const taken = [[left, top + tall - 7.5, left + wide, top + tall], [left, top, left + 10, top + tall]], isFree = (box) => box[0] > left + 1 && box[2] < left + wide - 1 && box[1] > top && !taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1]);
    for (const town of cities) {
      const turn = ((town.turn - from) % 360 + 360) % 360; if (turn >= 180 || town.time > most * 60) continue; const x = left + turn / 180 * wide, y = top + tall * (1 - town.time / 60 / most), size = town.isCity ? 3.2 : 2.6; pen.font = FONT(town.isCity ? 600 : 400, size); const long = pen.measureText(town.name).width;
      for (const [start, end, word] of [[x - 1.2, x + 2 + long, x + 1.8], [x - 2 - long, x + 1.2, x - 1.8 - long]]) { const box = [start, y - 1.9, end, y + 1.9]; if (!isFree(box)) continue; taken.push(box); pen.fillStyle = "#2a78d6"; pen.beginPath(); pen.arc(x, y, 0.8, 0, 7); pen.fill(); pen.fillStyle = INK; pen.fillText(town.name, word, y + size * 0.35); break; }
    }
  });
  let small = 2.4, credits; do { pen.font = FONT(400, small); credits = ["Print at 100% on A4; the ring is about 17 cm across. " + creditsOf(words).join(". ")].flatMap((one) => linesOf(pen, one, 279)); } while (credits.length * small * 1.25 > 16 && (small -= 0.1) > 1.2);
  pen.fillStyle = SOFT; credits.forEach((line, number) => pen.fillText(line, left, 190 + number * small * 1.25)); handOver(await pdfOf(canvas, 297, 210), "travel-times-ring.pdf", "application/pdf"); return "Saved: one sheet for A4, to cut out and glue.";
}
const MAKERS = { poster, picture, relief, ring };

// ---------------------------------------------------------------- files
// One page with one picture, in millimetres.
async function pdfOf(canvas, wide, high) {
  const picture = new Uint8Array(await (await blobOf(canvas, "image/jpeg", 0.93)).arrayBuffer()), points = (value) => (value * 72 / 25.4).toFixed(2), parts = [], places = []; let length = 0;
  const add = (part) => { const bytes = typeof part === "string" ? new TextEncoder().encode(part) : part; parts.push(bytes); length += bytes.length; }, object = (number, ...content) => { places[number] = length; add(number + " 0 obj\n"); content.forEach(add); add("\nendobj\n"); };
  const draw = `q ${points(wide)} 0 0 ${points(high)} 0 0 cm /P Do Q`; add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>"); object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>"); object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${points(wide)} ${points(high)}] /Resources << /XObject << /P 5 0 R >> >> /Contents 4 0 R >>`);
  object(4, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`); object(5, `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.length} >>\nstream\n`, picture, "\nendstream");
  const table = length; add("xref\n0 6\n0000000000 65535 f \n" + places.slice(1).map((place) => String(place).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
const CHECK = Uint32Array.from({ length: 256 }, (_, number) => { for (let bit = 0; bit < 8; bit++) number = number & 1 ? (number >>> 1) ^ 0xedb88320 : number >>> 1; return number; });
const checkOf = (bytes) => { let sum = 0xffffffff; for (let at = 0; at < bytes.length; at++) sum = CHECK[(sum ^ bytes[at]) & 255] ^ (sum >>> 8); return (sum ^ 0xffffffff) >>> 0; };
export async function zipOf(files) {
  const parts = [], list = []; let length = 0; const add = (bytes) => { parts.push(bytes); length += bytes.length; }, now = new Date(), day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(), time = (now.getHours() << 11) | (now.getMinutes() << 5);
  for (const [name, bytes] of files) {
    let packed = bytes, way = 0; try { packed = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); way = 8; } catch (error) { /* an older browser: as it is */ }
    const title = new TextEncoder().encode(name), fields = [20, 0x800, way, time, day], sum = checkOf(bytes), from = length, head = new DataView(new ArrayBuffer(30)); head.setUint32(0, 0x04034b50, true); fields.forEach((one, at) => head.setUint16(4 + 2 * at, one, true)); [sum, packed.length, bytes.length].forEach((one, at) => head.setUint32(14 + 4 * at, one, true)); head.setUint16(26, title.length, true);
    add(new Uint8Array(head.buffer)); add(title); add(packed);
    const entry = new DataView(new ArrayBuffer(46)); entry.setUint32(0, 0x02014b50, true); entry.setUint16(4, 20, true); fields.forEach((one, at) => entry.setUint16(6 + 2 * at, one, true)); [sum, packed.length, bytes.length].forEach((one, at) => entry.setUint32(16 + 4 * at, one, true)); entry.setUint16(28, title.length, true); entry.setUint32(42, from, true); list.push(new Uint8Array(entry.buffer), title);
  }
  const start = length; list.forEach(add); const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, length - start, true); end.setUint32(16, start, true); add(new Uint8Array(end.buffer));
  return new Blob(parts, { type: "application/zip" });
}
function handOver(blob, name, type) { const link = document.createElement("a"); link.href = URL.createObjectURL(new File([blob], name, { type })); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000); }

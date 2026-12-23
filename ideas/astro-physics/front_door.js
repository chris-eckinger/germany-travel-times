// Trial "front": everything seen from one front door in one picture, as in the "Map of the Universe" of Gott and others. Sideways the direction, upwards the
// distance, and every step upwards multiplies it: 1 km gets as much room as 100 km. Shapes stay right in the small. The map behind goes outwards ring by ring.
const NEAR = 0.3, FAR = 600, GROWTH = 2.6, TURN = 2 * Math.PI, EARTH = 6371, DEGREE = Math.PI / 180;
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
export async function showFrontDoor({ map, start, title, valueAtSpot, colourOf, isReady, timeText, loadTowns }) {
  const { latitude, longitude } = start, sine = Math.sin(latitude * DEGREE), cosine = Math.cos(latitude * DEGREE), before = { center: map.getCenter(), zoom: map.getZoom() };
  const layer = document.createElement("div"); layer.id = "frontDoor"; layer.setAttribute("role", "dialog"); layer.setAttribute("aria-label", title);
  layer.style.cssText = "position:fixed;inset:0;z-index:1000;overflow:auto;background:#fff;color:#1a1a1a;font:14px/1.4 Inter,system-ui,sans-serif";
  layer.innerHTML = '<div style="position:sticky;top:0;background:#fff;padding:8px 12px;display:flex;gap:12px;align-items:start;box-shadow:0 1px 4px #0003;z-index:1"><div style="flex:1"><b></b><div role="status"></div></div><button type="button" class="quiet">Close</button></div><div style="padding:0 6px 12px"><canvas style="display:block;margin:0 auto;touch-action:pan-y"></canvas></div>';
  const [heading, note, button, canvas] = ["b", "[role=status]", "button", "canvas"].map((which) => layer.querySelector(which)); heading.textContent = title; document.body.append(layer);
  let isOpen = true; const lastFocus = document.activeElement;
  const close = () => { if (!isOpen) return; isOpen = false; layer.remove(); document.removeEventListener("keydown", onKey); map.jumpTo(before); if (lastFocus) lastFocus.focus(); }, onKey = (event) => { if (event.key === "Escape") close(); };
  button.onclick = close; document.addEventListener("keydown", onKey); button.focus();

  const left = 52, below = 26, cssWide = Math.min(900, layer.clientWidth - 12) - left, share = Math.min(2, devicePixelRatio || 1), wide = Math.round(cssWide * Math.min(share, 900 / cssWide)), high = Math.round(wide * Math.log(FAR / NEAR) / TURN), cssHigh = cssWide * high / wide;
  canvas.width = (cssWide + left) * share; canvas.height = (cssHigh + below) * share; canvas.style.width = cssWide + left + "px"; canvas.style.height = cssHigh + below + "px";
  const context = canvas.getContext("2d"); context.scale(share, share); context.imageSmoothingEnabled = false; context.font = "12px Inter,system-ui,sans-serif";
  const small = document.createElement("canvas"); small.width = wide; small.height = high; const ink = small.getContext("2d"), values = new Float32Array(wide * high).fill(-2);
  const heightOf = (distance) => cssHigh - cssWide * Math.log(distance / NEAR) / TURN;
  let names = []; loadTowns().then((found) => { names = found; draw(); }).catch(() => { /* a picture without names */ });
  function draw() {
    context.fillStyle = "#fff"; context.fillRect(0, 0, cssWide + left, cssHigh + below); context.fillStyle = "#e4e8ec"; context.fillRect(left, 0, cssWide, cssHigh); context.globalAlpha = 0.85; context.drawImage(small, left, 0, cssWide, cssHigh); context.globalAlpha = 1;
    context.textBaseline = "middle"; context.textAlign = "right"; context.lineWidth = 1;
    for (const distance of [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]) { const y = heightOf(distance); context.fillStyle = "#333"; context.fillText(distance + " km", left - 4, y); context.fillStyle = "#0005"; context.fillRect(left, y, cssWide, 0.5); }
    context.fillStyle = "#222"; ["South", "West", "North", "East", "South"].forEach((word, number) => { context.textAlign = ["left", "center", "center", "center", "right"][number]; context.fillText(word, left + cssWide * number / 4, cssHigh + 14); });
    const taken = []; context.textAlign = "center";
    for (const { name, latitude: north, longitude: east, isCity } of names) {
      const turn = (east - longitude) * DEGREE, up = north * DEGREE, part = sine * Math.sin(up) + cosine * Math.cos(up) * Math.cos(turn), distance = EARTH * Math.acos(Math.min(1, part)); if (distance < 2 || distance > reached * 0.98) continue;
      const x = left + cssWide * (Math.atan2(Math.sin(turn) * Math.cos(up), cosine * Math.sin(up) - sine * Math.cos(up) * Math.cos(turn)) / TURN + 0.5), y = heightOf(distance);
      context.font = (isCity ? "600 12px" : "11px") + " Inter,system-ui,sans-serif"; const half = context.measureText(name).width / 2 + 4;
      if (x - half < left || x + half > left + cssWide || y < 4 || y > cssHigh - 18 || taken.some((one) => Math.abs(one.x - x) < one.half + half && Math.abs(one.y - y) < 19)) continue;
      taken.push({ x, y, half }); context.fillStyle = "#000"; context.beginPath(); context.arc(x, y, 1.8, 0, TURN); context.fill(); context.strokeStyle = "#ffffffe6"; context.lineWidth = 3; context.lineJoin = "round"; context.strokeText(name, x, y + 9); context.fillText(name, x, y + 9);
    }
    context.font = "12px Inter,system-ui,sans-serif";
  }
  // A tap or the mouse tells the time at that spot.
  const plain = "Left to right: the direction. Upwards: the distance, each line two or three times as far as the one before. Touch the picture to read a time.";
  canvas.onpointermove = canvas.onpointerdown = (event) => {
    const box = canvas.getBoundingClientRect(), column = Math.floor((event.clientX - box.left - left) / cssWide * wide), row = Math.floor((event.clientY - box.top) / cssHigh * high); if (column < 0 || column >= wide || row < 0 || row >= high) return;
    const value = values[row * wide + column], distance = NEAR * Math.exp((high - row - 0.5) * TURN / wide), way = ["south", "south-west", "west", "north-west", "north", "north-east", "east", "south-east"][Math.round(column / wide * 8) % 8];
    if (value > -2) note.textContent = (distance < 10 ? distance.toFixed(1) : Math.round(distance)) + " km to the " + way + ": " + (value < 0 ? "no connection within 24 hours" : timeText(value));
  };

  // The view follows the picture upwards, unless the visitor scrolls.
  let reached = NEAR, follows = true; draw(); for (const kind of ["wheel", "touchmove", "keydown"]) layer.addEventListener(kind, () => { follows = false; }, { passive: true });
  const follow = () => { if (follows) layer.scrollTop = canvas.offsetTop + heightOf(reached) - layer.clientHeight * 0.4; }; layer.scrollTop = layer.scrollHeight;
  const half = Math.min(map.getContainer().clientWidth, map.getContainer().clientHeight) / 2;
  for (let from = NEAR; from < FAR && isOpen;) {
    const to = Math.min(FAR, from === NEAR ? 2 : from * GROWTH);
    note.textContent = "Going outwards: " + Math.round(to) + " km";
    map.jumpTo({ center: [longitude, latitude], zoom: Math.max(map.getMinZoom(), Math.min(14, Math.log2(78271.5 * cosine * half / (to * 1000)))) });
    for (let quiet = 0, waited = 0; quiet < 3 && waited < 60000 && isOpen; waited += 120) { await pause(120); quiet = isReady() ? quiet + 1 : 0; }
    if (!isOpen) return;
    const lowest = Math.min(high, high - Math.floor(Math.log(from / NEAR) * wide / TURN)), highest = Math.max(0, high - Math.floor(Math.log(to / NEAR) * wide / TURN)), picture = ink.createImageData(wide, lowest - highest);
    for (let row = highest, last = performance.now(); row < lowest; row++) {
      const angle = NEAR * Math.exp((high - row - 0.5) * TURN / wide) / EARTH, up = Math.cos(angle), out = Math.sin(angle);
      for (let column = 0; column < wide; column++) {
        const way = ((column + 0.5) / wide - 0.5) * TURN, high2 = Math.asin(sine * up + cosine * out * Math.cos(way)), across = longitude + Math.atan2(Math.sin(way) * out * cosine, up - sine * Math.sin(high2)) / DEGREE, value = valueAtSpot(high2 / DEGREE, across);
        if (value === null || value === undefined) continue;
        const at = row * wide + column, [red, green, blue] = colourOf(value), place = (at - highest * wide) * 4; values[at] = value === value ? value : -1; picture.data[place] = red; picture.data[place + 1] = green; picture.data[place + 2] = blue; picture.data[place + 3] = 255;
      }
      if (performance.now() - last > 40) { await pause(0); if (!isOpen) return; last = performance.now(); }
    }
    ink.putImageData(picture, 0, highest); reached = to; draw(); follow(); from = to;
  }
  if (isOpen) { note.textContent = plain; map.jumpTo(before); layer.dataset.done = "yes"; }
}

// Trial "scale": what each of the places reaches within one, two or three hours, side by side and all at the same scale, as planets are shown.
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)), DEGREE = Math.PI / 180;
const REACH = { 60: 38, 120: 130, 180: 230 }, CIRCLE = { 60: 25, 120: 50, 180: 100 };       // half the width of a picture and the thin circle, in km
export async function showToScale({ map, places, words, colourOf, isReady, loadTowns, onClose }) {
  const before = { center: map.getCenter(), zoom: map.getZoom() }, lastFocus = document.activeElement, layer = document.createElement("div"); layer.id = "toScale"; layer.setAttribute("role", "dialog"); layer.setAttribute("aria-label", "Your places at the same scale");
  layer.style.cssText = "position:fixed;inset:0;z-index:1000;overflow:auto;background:#fff;color:#1a1a1a;font:14px/1.4 Inter,system-ui,sans-serif";
  layer.innerHTML = '<div style="position:sticky;top:0;z-index:1;background:#fff;padding:8px 12px;display:flex;gap:12px;align-items:start;box-shadow:0 1px 4px #0003"><div style="flex:1"><b>Your places at the same scale</b><div role="status"></div><div class="hours" style="margin-top:6px;display:flex;gap:6px"></div></div><button type="button" class="quiet close">Close</button></div><div class="all" style="display:grid;gap:10px;padding:10px"></div>';
  const [note, hours, closing, all] = ["[role=status]", ".hours", ".close", ".all"].map((which) => layer.querySelector(which)); document.body.append(layer);
  let isOpen = true, run = 0, towns = []; const close = () => { if (!isOpen) return; isOpen = false; layer.remove(); onClose(); document.removeEventListener("keydown", onKey); map.jumpTo(before); if (lastFocus) lastFocus.focus({ preventScroll: true }); }, onKey = (event) => { if (event.key === "Escape") close(); };
  closing.onclick = close; document.addEventListener("keydown", onKey); closing.focus();
  const across = layer.clientWidth - 20, columns = Math.min(places.length, Math.max(2, Math.floor(across / 330))), size = Math.floor(Math.min((across - 10 * (columns - 1)) / columns, 520)), share = Math.min(2, devicePixelRatio || 1), fine = Math.round(size * Math.min(share, 420 / size));
  all.style.gridTemplateColumns = "repeat(" + columns + ", " + size + "px)"; all.style.justifyContent = "center";
  const pictures = places.map((place) => { const box = document.createElement("div"); box.innerHTML = '<div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div><canvas style="display:block;border-radius:6px"></canvas><div class="size"></div>'; box.style.minWidth = "0"; box.children[0].textContent = place.name; box.children[0].title = place.name; const canvas = box.children[1]; canvas.width = canvas.height = size * share; canvas.style.width = canvas.style.height = size + "px"; all.append(box); return { canvas, size: box.children[2] }; });
  const buttons = [60, 120, 180].map((limit) => { const button = document.createElement("button"); button.type = "button"; button.className = "quiet"; button.textContent = limit / 60 + " h"; button.onclick = () => show(limit); hours.append(button); return button; });
  try { towns = await loadTowns(); } catch (error) { /* pictures without names */ }
  async function show(limit) {
    const mine = ++run, reach = REACH[limit]; layer.dataset.done = ""; buttons.forEach((button, at) => { const isIt = (at + 1) * 60 === limit; button.setAttribute("aria-pressed", String(isIt)); button.style.fontWeight = isIt ? "700" : ""; button.style.borderColor = isIt ? "#1a1a1a" : ""; });
    for (const { canvas, size: text } of pictures) { const ink = canvas.getContext("2d"); ink.setTransform(1, 0, 0, 1, 0, 0); ink.fillStyle = "#eef1f4"; ink.fillRect(0, 0, canvas.width, canvas.height); text.textContent = "…"; }
    const areas = [];
    for (let number = 0; number < places.length; number++) {
      const { latitude, longitude, timeAt } = places[number], cosine = Math.cos(latitude * DEGREE); note.textContent = "Calculating " + (number + 1) + " of " + places.length + " …";
      map.jumpTo({ center: [longitude, latitude], zoom: Math.max(map.getMinZoom(), Math.log2(78271.5 * cosine * Math.min(map.getContainer().clientWidth, map.getContainer().clientHeight) / 2 / (reach * 1000))) });
      for (let quiet = 0, waited = 0; quiet < 3 && waited < 60000 && isOpen && mine === run; waited += 120) { await pause(120); quiet = isReady() ? quiet + 1 : 0; }
      if (!isOpen || mine !== run) return;
      const small = document.createElement("canvas"); small.width = small.height = fine; const picture = small.getContext("2d").createImageData(fine, fine); let count = 0, missing = 0;
      for (let row = 0; row < fine; row++) for (let column = 0; column < fine; column++) {
        const north = latitude + (0.5 - (row + 0.5) / fine) * 2 * reach / 111.2, east = longitude + ((column + 0.5) / fine - 0.5) * 2 * reach / (111.2 * Math.cos(north * DEGREE)), time = timeAt(north, east); if (time === undefined) missing++; if (!(time < limit - 0.5)) continue;
        const [red, green, blue] = colourOf(time), at = 4 * (row * fine + column); count++; picture.data[at] = red; picture.data[at + 1] = green; picture.data[at + 2] = blue; picture.data[at + 3] = 255;
      }
      small.getContext("2d").putImageData(picture, 0, 0);
      const ink = pictures[number].canvas.getContext("2d"); ink.setTransform(share, 0, 0, share, 0, 0); ink.imageSmoothingEnabled = false; ink.drawImage(small, 0, 0, size, size);
      ink.strokeStyle = "#0007"; ink.lineWidth = 1; ink.setLineDash([3, 3]); ink.beginPath(); ink.arc(size / 2, size / 2, size / 2 * CIRCLE[limit] / reach, 0, 7); ink.stroke(); ink.setLineDash([]);
      ink.font = "11px Inter,system-ui,sans-serif"; ink.textAlign = "center"; ink.textBaseline = "middle"; const taken = [], write = (text, x, y) => { ink.strokeStyle = "#fffd"; ink.lineWidth = 3; ink.lineJoin = "round"; ink.strokeText(text, x, y); ink.fillStyle = "#111"; ink.fillText(text, x, y); };
      write(CIRCLE[limit] + " km", size / 2, size / 2 + size / 2 * CIRCLE[limit] / reach); taken.push({ x: size / 2, y: size / 2 + size / 2 * CIRCLE[limit] / reach, half: 24 });
      ink.fillStyle = "#000"; ink.beginPath(); ink.arc(size / 2, size / 2, 3.5, 0, 7); ink.fill();
      for (const town of towns) {
        if (!town.isCity) continue; const x = size / 2 + (town.longitude - longitude) * 111.2 * Math.cos(town.latitude * DEGREE) / reach * size / 2, y = size / 2 - (town.latitude - latitude) * 111.2 / reach * size / 2, half = ink.measureText(town.name).width / 2 + 3;
        if (x - half < 0 || x + half > size || y < 8 || y > size - 18 || taken.some((one) => Math.abs(one.x - x) < one.half + half && Math.abs(one.y - y) < 24) || taken.length > 9) continue;
        taken.push({ x, y, half }); ink.fillStyle = "#111"; ink.beginPath(); ink.arc(x, y, 1.6, 0, 7); ink.fill(); write(town.name, x, y + 9);
      }
      const area = count * (2 * reach / fine) ** 2, digits = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, area))) - 1); areas.push(area);
      pictures[number].size.textContent = missing > fine * fine / 100 && missing < fine * fine * 0.99 ? "not complete" : "about " + (Math.round(area / digits) * digits).toLocaleString("en") + " km² in this picture"; layer.dataset.missing = (layer.dataset.missing || "") + " " + missing;
    }
    note.textContent = "Coloured: " + (words === "to" ? "from where one is there" : "what one reaches") + " within " + limit / 60 + " h, in the colours of the map. Every picture shows " + 2 * reach + " km from side to side."; layer.dataset.done = areas.map((area) => area.toFixed(0)).join(" ");
  }
  await show(60);
}

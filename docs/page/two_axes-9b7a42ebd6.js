// Trial "between": every known town as a dot, sideways the time to one place, upwards to the other, as in the Hertzsprung-Russell diagram of the stars.
// All towns are drawn alike; none is picked out. A tap on a dot shows the town on the map.
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
export async function showTwoAxes({ map, places, names, words, timesAt, colourAt, isReady, timeText, loadTowns, choose, onClose }) {
  const before = { center: map.getCenter(), zoom: map.getZoom() }, lastFocus = document.activeElement, layer = document.createElement("div"); layer.id = "twoAxes"; layer.setAttribute("role", "dialog"); layer.setAttribute("aria-label", "Towns between your two places");
  layer.style.cssText = "position:fixed;inset:0;z-index:1000;overflow:auto;background:#fff;color:#1a1a1a;font:14px/1.4 Inter,system-ui,sans-serif";
  layer.innerHTML = '<div style="padding:8px 12px;display:flex;gap:12px;align-items:start"><div style="flex:1"><b>Towns between your two places</b><div role="status">Calculating…</div></div><button type="button" class="quiet">Close</button></div><canvas style="display:block;margin:0 auto;cursor:pointer"></canvas>';
  const [note, button, canvas] = ["[role=status]", "button", "canvas"].map((which) => layer.querySelector(which)); document.body.append(layer);
  let isOpen = true; const close = (stays) => { if (!isOpen) return; isOpen = false; layer.remove(); onClose(); document.removeEventListener("keydown", onKey); if (stays !== true) map.jumpTo(before); if (lastFocus) lastFocus.focus({ preventScroll: true }); }, onKey = (event) => { if (event.key === "Escape") close(); };
  button.onclick = close; document.addEventListener("keydown", onKey); button.focus();
  const [first, second] = places, wide = Math.abs(first.longitude - second.longitude), high = Math.abs(first.latitude - second.latitude), room = Math.max(0.35, 0.4 * Math.max(high, wide * 0.65));
  map.jumpTo(map.cameraForBounds([[Math.min(first.longitude, second.longitude) - room * 1.5, Math.min(first.latitude, second.latitude) - room], [Math.max(first.longitude, second.longitude) + room * 1.5, Math.max(first.latitude, second.latitude) + room]], { padding: 0 }));
  let towns = []; try { towns = await loadTowns(); } catch (error) { note.textContent = "The list of towns did not load."; return; }
  for (let quiet = 0, waited = 0; quiet < 3 && waited < 60000 && isOpen; waited += 120) { await pause(120); quiet = isReady() ? quiet + 1 : 0; }
  if (!isOpen) return;
  const between = Math.max(...places.map((place, at) => { const times = timesAt(place.latitude, place.longitude); return times ? times[1 - at] : NaN; }).filter((time) => time === time), 30), limit = Math.max(60, Math.ceil(between * 1.2 / 30) * 30), step = limit <= 150 ? 30 : limit <= 480 ? 60 : 120;
  const box = map.getBounds(), dots = []; let missing = 0; for (const town of towns) { const times = timesAt(town.latitude, town.longitude); if (times === undefined && box.contains([town.longitude, town.latitude])) missing++; if (times && times[0] <= limit && times[1] <= limit) dots.push({ ...town, times, colour: colourAt(town.latitude, town.longitude) }); }
  note.textContent = dots.length ? "Each dot is a town. Further left: nearer to " + names[0] + ". Further down: nearer to " + names[1] + ". On the dashed line both have the same way. Tap a dot." + (missing ? " " + missing + " towns are missing, because their times are not there yet." : "") : "No town within " + timeText(limit) + " of both.";
  const share = Math.min(2, devicePixelRatio || 1), W = Math.min(900, layer.clientWidth - 8), H = Math.max(300, Math.min(W * 1.15, innerHeight - canvas.offsetTop - 14)), left = 46, below = 44, right = 12, top = 24, wideIn = W - left - right, highIn = H - top - below;
  canvas.width = W * share; canvas.height = H * share; canvas.style.width = W + "px"; canvas.style.height = H + "px";
  const context = canvas.getContext("2d"), x = (minutes) => left + wideIn * minutes / limit, y = (minutes) => top + highIn * (1 - minutes / limit), short = (name, most) => { let text = name; while (context.measureText(text).width > most && text.length > 4) text = text.slice(0, -2).trimEnd() + "…"; return text; };
  function draw(chosen) {
    context.setTransform(share, 0, 0, share, 0, 0); context.fillStyle = "#fff"; context.fillRect(0, 0, W, H); context.font = "12px Inter,system-ui,sans-serif"; context.textBaseline = "middle";
    for (let minutes = 0; minutes <= limit; minutes += step) { context.fillStyle = "#0002"; context.fillRect(x(minutes), top, 1, highIn); context.fillRect(left, y(minutes), wideIn, 1); context.fillStyle = "#444"; const label = minutes ? timeText(minutes) : "0"; context.textAlign = minutes + step > limit ? "right" : "center"; context.fillText(label, x(minutes) + (minutes + step > limit ? 8 : 0), top + highIn + 12); context.textAlign = "right"; if (minutes) context.fillText(label, left - 5, y(minutes)); }
    context.lineWidth = 1; context.setLineDash([4, 4]); context.strokeStyle = "#0006"; context.beginPath(); context.moveTo(x(0), y(0)); context.lineTo(x(limit), y(limit)); context.stroke(); context.setLineDash([]);
    context.fillStyle = "#111"; context.font = "600 13px Inter,system-ui,sans-serif"; context.textAlign = "left"; context.fillText(short("↑ " + words + " " + names[1], W - left - 10), left, 10); context.textAlign = "right"; context.fillText(short(words + " " + names[0], W - left - 30) + " →", W - right, H - 10);
    for (const dot of dots) { context.beginPath(); context.arc(x(dot.times[0]), y(dot.times[1]), dot.isCity ? 5 : 3, 0, 7); context.fillStyle = dot.colour; context.fill(); context.lineWidth = 0.7; context.strokeStyle = "#0009"; context.stroke(); }
    const taken = dots.filter((dot) => dot.isCity).map((dot) => ({ x: x(dot.times[0]), y: y(dot.times[1]), half: 5, tall: 5 }));
    for (const dot of [...(chosen ? [chosen] : []), ...dots]) {
      context.font = (dot.isCity || dot === chosen ? "600 " : "") + (dot.isCity ? "12px" : "11px") + " Inter,system-ui,sans-serif"; const half = context.measureText(dot.name).width / 2 + 2, atX = x(dot.times[0]) + half + 7, atY = y(dot.times[1]);
      if (dot !== chosen && (atX + half > W || atY < top + 6 || taken.some((one) => Math.abs(one.x - atX) < one.half + half && Math.abs(one.y - atY) < one.tall + 7))) continue;
      const shownX = Math.min(atX, W - half); taken.push({ x: shownX, y: atY, half, tall: 7 }); context.textAlign = "center"; context.strokeStyle = "#fffd"; context.lineWidth = 3; context.lineJoin = "round"; context.strokeText(dot.name, shownX, atY); context.fillStyle = "#111"; context.fillText(dot.name, shownX, atY);
    }
  }
  const nearest = (event) => { const box = canvas.getBoundingClientRect(), atX = event.clientX - box.left, atY = event.clientY - box.top; let best = null, least = 24; for (const dot of dots) { const away = Math.hypot(x(dot.times[0]) - atX, y(dot.times[1]) - atY); if (away < least) { least = away; best = dot; } } return best; };
  const tell = (dot) => { note.innerHTML = ""; note.append(dot.name + ": about " + dot.times.map((time, at) => timeText(time) + " " + words + " " + names[at]).join(", ") + ". "); const show = document.createElement("button"); show.type = "button"; show.className = "quiet"; show.textContent = "Show on the map"; show.onclick = () => { close(true); choose(dot); }; note.append(show); draw(dot); };
  canvas.onclick = (event) => { const dot = nearest(event); if (dot) tell(dot); };
  draw(); layer.dataset.missing = String(missing); layer.dataset.done = String(dots.length); layer.dots = dots.map((dot) => ({ name: dot.name, times: dot.times, x: x(dot.times[0]), y: y(dot.times[1]), latitude: dot.latitude, longitude: dot.longitude }));
}

// Idea 63: a sheet of paper instead of a white hole. One file, nothing loaded, nothing done until somebody prints.
// The browser empties the map's picture after drawing it, so a printer finds nothing. Here the map is drawn once more at "beforeprint" and copied in the same moment.
(() => {
  const css = document.createElement("style"); css.textContent = `
#printSheet { display: none; }
@media print {
  @page { margin: 12mm; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body > *:not(#printSheet) { display: none !important; }
  #printSheet { display: block; color: #111; font-size: 10pt; line-height: 1.35; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #printSheet h1 { font-size: 15pt; margin: 0 0 1mm; } #printSheet p { margin: 0 0 2mm; }
  #printSheet canvas { display: block; max-width: 100%; max-height: 72vh; border: 0.3mm solid #999; margin: 2mm 0; }
  #printSheet .sheetScale { max-width: 120mm; break-inside: avoid; } #printSheet .sheetScale * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #printSheet .sheetSmall { font-size: 8pt; color: #444; }
}`;
  const sheet = document.createElement("div"); sheet.id = "printSheet"; sheet.setAttribute("aria-hidden", "true"); document.head.append(css); document.body.append(sheet);
  const add = (tag, text, name) => { const e = document.createElement(tag); if (text) e.textContent = text; if (name) e.className = name; sheet.append(e); return e; };
  const seen = (id) => { const e = document.getElementById(id); return e && !e.hidden && e.innerText.trim() ? e : null; };
  addEventListener("beforeprint", () => {
    const page = globalThis.germanyTravelTimes; sheet.replaceChildren(); if (!page) return;
    const map = page.map, names = [...document.querySelectorAll("#placesList input[type=text]")].map((e) => e.value).filter(Boolean);
    add("h1", document.getElementById("legendTitle").textContent);
    if (names.length) add("p", (names.length > 12 ? names.slice(0, 12).join(", ") + ` and ${names.length - 12} more` : names.join(", ")));
    if (!page.isComplete()) add("p", "Printed while the map was still being calculated: some tiles are missing or not final.");
    map.resize(); map.redraw(); const from = map.getCanvas(), copy = add("canvas"), pen = copy.getContext("2d"), box = from.getBoundingClientRect(), dots = from.width / box.width;
    copy.width = from.width; copy.height = from.height; pen.drawImage(from, 0, 0); pen.scale(dots, dots);
    const bar = document.querySelector(".maplibregl-ctrl-scale");                                       // the scale bar stands beside the map's picture, not in it
    if (bar) { const w = bar.getBoundingClientRect().width, x = box.width - w - 14, y = box.height - 14; pen.fillStyle = "rgba(255,255,255,.85)"; pen.fillRect(x - 5, y - 19, w + 10, 26); pen.strokeStyle = pen.fillStyle = "#222"; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(x, y - 5); pen.lineTo(x, y); pen.lineTo(x + w, y); pen.lineTo(x + w, y - 5); pen.stroke(); pen.font = "11px sans-serif"; pen.fillText(bar.textContent, x + 4, y - 6); }
    for (const pin of document.querySelectorAll("#map .maplibregl-marker")) { const r = pin.getBoundingClientRect(), x = r.left + r.width / 2 - box.left, y = r.top + r.height / 2 - box.top; if (!r.width) continue; pen.beginPath(); pen.arc(x, y, 8, 0, 7); pen.fillStyle = "#111"; pen.fill(); pen.fillStyle = "#fff"; pen.font = "bold 10px sans-serif"; pen.textAlign = "center"; pen.fillText(pin.textContent.trim().slice(0, 2), x, y + 3.5); pen.textAlign = "left"; }
    for (const id of ["legendScale", "compareLegend"]) { const e = seen(id); if (e && getComputedStyle(e).display !== "none") { const c = e.cloneNode(true); c.removeAttribute("id"); const box = add("div", "", "sheetScale"); c.style.cssText = "display:flex;gap:4px"; box.append(c); } }
    const note = document.getElementById("legendNote").textContent; if (note) add("p", note);
    const card = seen("selectionCard"); if (card) add("p", [seen("selectionName"), seen("selectionValues")].filter(Boolean).map((e) => e.innerText.replace(/\s*\n\s*/g, " · ")).join(": "));
    add("p", `Printed on ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} from ${location.host}${location.pathname}. © OpenStreetMap contributors · OpenFreeMap © OpenMapTiles · timetables and all sources: see the page.`, "sheetSmall");
  });
  addEventListener("afterprint", () => sheet.replaceChildren());
})();

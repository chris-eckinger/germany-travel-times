// A sheet of paper with the map on it. Nothing happens until the browser says that printing begins ("Save as PDF" included).
// The browser throws the picture of the map away once it is on the screen, so a printer would find a white hole. The map is drawn once more here and
// copied in the same moment. What the sheet looks like: "On paper" in style.css, which also hides everything else while printing.

const PLACES_NAMED = 60, DOT = 8, SMALL_DOT = 6.5, MANY = 12;

// page: { mapView, places() with the names for others, wordsToShare(text), isComplete(), sources() }
export function setUpPrinting(page) {
  const sheet = document.createElement("div"); sheet.id = "printSheet"; sheet.setAttribute("aria-hidden", "true"); document.body.append(sheet);
  const add = (tag, text, name) => { const one = document.createElement(tag); if (text) one.textContent = text; if (name) one.className = name; sheet.append(one); return one; };
  const clear = () => sheet.replaceChildren();

  function drawMap(places) {
    const map = page.mapView.map, hasRings = map.getLayer("place-dots");
    if (hasRings) map.setLayoutProperty("place-dots", "visibility", "none"); map.redraw();      // they carry the visitor's own names; the sheet has numbers and a list
    const from = map.getCanvas(), box = from.getBoundingClientRect(), copy = add("canvas"), pen = copy.getContext("2d");
    copy.width = from.width; copy.height = from.height; pen.drawImage(from, 0, 0); if (hasRings) map.setLayoutProperty("place-dots", "visibility", "visible"); pen.scale(from.width / box.width, from.height / box.height);
    pen.strokeStyle = "#999"; pen.lineWidth = 2; pen.strokeRect(0, 0, box.width, box.height);                    // the frame: around the element it would stand a little off in Chromium
    pen.textAlign = "center"; const radius = places.length > MANY ? SMALL_DOT : DOT;
    places.forEach((place, index) => {
      const spot = map.project([place.longitude, place.latitude]); spot.x += (2 * radius + 2) * places.slice(0, index).filter((one) => one.latitude === place.latitude && one.longitude === place.longitude).length;      // several places of one tile stand side by side
      if (spot.x < 0 || spot.y < 0 || spot.x > box.width || spot.y > box.height) return;
      pen.beginPath(); pen.arc(spot.x, spot.y, radius, 0, 7); pen.fillStyle = "#0b0b0b"; pen.fill(); pen.strokeStyle = "#fff"; pen.lineWidth = 1.5; pen.stroke();
      pen.fillStyle = "#fff"; pen.font = "bold " + (radius + 2) + "px sans-serif"; pen.fillText(String(index + 1), spot.x, spot.y + radius * 0.45);
    });
    // The page's scale stands beside the picture and is hidden on phones, so the sheet gets its own: the longest round length up to 110 points.
    const y = box.height - 14, metres = map.unproject([box.width / 2, y]).distanceTo(map.unproject([box.width / 2 + 100, y])) / 100;
    const long = [1, 2, 5].flatMap((one) => [1, 10, 100, 1000, 1e4, 1e5, 1e6].map((ten) => one * ten)).filter((one) => one / metres <= 110).sort((a, b) => b - a)[0]; if (!long) return;
    const width = long / metres, x = box.width - width - 14; pen.textAlign = "left";
    pen.fillStyle = "rgba(255, 255, 255, 0.85)"; pen.fillRect(x - 5, y - 19, width + 10, 26); pen.strokeStyle = pen.fillStyle = "#222"; pen.lineWidth = 2;
    pen.beginPath(); pen.moveTo(x, y - 5); pen.lineTo(x, y); pen.lineTo(x + width, y); pen.lineTo(x + width, y - 5); pen.stroke(); pen.font = "11px sans-serif"; pen.fillText(long < 1000 ? long + " m" : long / 1000 + " km", x + 4, y - 6);
  }

  // The map keeps its size while printing: it would take the size of the paper for a new window and load other tiles.
  const holder = page.mapView.map.getContainer(), hold = () => { const box = holder.getBoundingClientRect(); holder.style.setProperty("--print-width", box.width + "px"); holder.style.setProperty("--print-height", box.height + "px"); };

  addEventListener("beforeprint", () => {
    clear(); hold();
    const places = page.places(), text = (id) => { const one = document.getElementById(id); return one && !one.closest("[hidden]") ? one.innerText.trim().replace(/\s*\n\s*/g, " · ") : ""; };
    add("h1", document.getElementById("legendTitle").textContent || "Travel Times");
    if (places.length) add("p", places.slice(0, PLACES_NAMED).map((place, index) => (index + 1) + " " + place.name).join(", ") + (places.length > PLACES_NAMED ? " and " + (places.length - PLACES_NAMED) + " more" : ""), places.length > MANY ? "sheetSmall" : "");
    if (places.length && !page.isComplete()) add("p", "Printed while the map was still being calculated: some tiles are missing or not final.");
    drawMap(places);
    const legend = document.getElementById("legend").cloneNode(true); for (const one of legend.querySelectorAll("#legendTitle, #legendCredits, .filterRow")) one.remove(); sheet.append(legend);
    const spot = text("selectionName"), times = text("selectionValues"); if ((spot || times) && !/^This is your place/.test(times)) add("p", [spot, times].filter(Boolean).join(": "));
    add("p", "Printed on " + new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + " from " + location.host + location.pathname + ". © OpenStreetMap contributors · OpenFreeMap © OpenMapTiles. " + page.sources(), "sheetSmall");
    const words = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT); while (words.nextNode()) words.currentNode.data = page.wordsToShare(words.currentNode.data);
    for (const one of sheet.querySelectorAll("[title], [aria-label], [data-mark]")) for (const words of ["title", "aria-label", "data-mark"]) one.removeAttribute(words);
    // Not at "afterprint": some browsers send it before they have read the sheet.
    addEventListener("pointerdown", clear, { once: true, capture: true });
  });
}

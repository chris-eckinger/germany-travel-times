// ON TRIAL (resultmaps): a small outline of the country with a dot, beside a result of the search, so that places of the same name can be told apart at a glance.
import { downloadJson } from "./data-7b252c7683.js?v=7b252c7683";

const WIDTH = 34, HEIGHT = 40, EDGE = 4;
let outlines = null;
const loadOutlines = () => (outlines = outlines || downloadJson("overview.json").catch((error) => { outlines = null; throw error; }));

function isInside(rings, x, y) {
  let inside = false;
  for (const ring of rings) for (let at = 0, before = ring.length - 1; at < ring.length; before = at++) {
    const [oneX, oneY] = ring[at], [otherX, otherY] = ring[before];
    if ((oneY > y) !== (otherY > y) && x < (otherX - oneX) * (y - oneY) / (otherY - oneY) + oneX) inside = !inside;
  }
  return inside;
}
// The outlines are rough: a place on the coast or a border can lie a little outside. Then the country with the nearest corner is the one, up to about 30 km.
function countryOf(all, x, y) {
  const holding = Object.keys(all).find((key) => isInside(all[key], x, y)); if (holding) return holding;
  const narrower = Math.cos(y * Math.PI / 180); let nearest = "", best = 0.3 ** 2;
  for (const [key, rings] of Object.entries(all)) for (const ring of rings) for (const [otherX, otherY] of ring) { const distance = ((otherX - x) * narrower) ** 2 + (otherY - y) ** 2; if (distance < best) { best = distance; nearest = key; } }
  return nearest;
}
// The outline of a country, drawn once, and where a spot lies on it.
const drawnCountries = new Map();
function drawCountry(rings, sharp) {
  let west = 180, east = -180, south = 90, north = -90;
  for (const ring of rings) for (const [x, y] of ring) { west = Math.min(west, x); east = Math.max(east, x); south = Math.min(south, y); north = Math.max(north, y); }
  const narrower = Math.cos((south + north) / 2 * Math.PI / 180), scale = Math.min((WIDTH - 2 * EDGE) / ((east - west) * narrower), (HEIGHT - 2 * EDGE) / (north - south));
  const across = (x) => WIDTH / 2 + (x - (west + east) / 2) * narrower * scale, down = (y) => HEIGHT / 2 - (y - (south + north) / 2) * scale;
  const picture = document.createElement("canvas"), context = picture.getContext("2d"); picture.width = WIDTH * sharp; picture.height = HEIGHT * sharp;
  context.scale(sharp, sharp); context.beginPath();
  for (const ring of rings) { ring.forEach(([x, y], at) => (at ? context.lineTo(across(x), down(y)) : context.moveTo(across(x), down(y)))); context.closePath(); }
  context.fillStyle = "#c3c2bd"; context.fill();
  return { picture, across, down };
}
// finer: () => the rings of the country the page itself knows at this spot, for countries that are not among the rough outlines.
// An empty canvas that is filled when the outlines are there; it keeps its room, so that nothing moves under a finger.
export function spotPicture({ latitude, longitude }, finer) {
  const canvas = document.createElement("canvas"), sharp = Math.max(2, Math.ceil(devicePixelRatio || 1));
  canvas.className = "spotPicture"; canvas.width = WIDTH * sharp; canvas.height = HEIGHT * sharp; canvas.setAttribute("aria-hidden", "true");
  loadOutlines().then((all) => {
    const known = finer(), key = known && !all[known.key] ? known.key : countryOf(all, longitude, latitude); if (!key) return;
    const { picture, across, down } = drawnCountries.get(key) || drawnCountries.set(key, drawCountry(all[key] || known.rings, sharp)).get(key), context = canvas.getContext("2d");
    context.drawImage(picture, 0, 0); context.scale(sharp, sharp);
    context.beginPath(); context.arc(across(longitude), down(latitude), 3.6, 0, 7); context.fillStyle = "#1f5fae"; context.fill(); context.lineWidth = 1.4; context.strokeStyle = "#fff"; context.stroke();
    canvas.dataset.country = key;
  }).catch(() => { /* the picture is a convenience */ });
  return canvas;
}

// What is typed or pasted into the search field when it is no name: coordinates, or a link from another map. Read here, asked of nobody.
// pastedPlace(text) gives null (a name or an address: search as usual), { latitude, longitude, name } (name may be ""),
// or { unread: true, words } (a link that does not say where; words: the name it holds, or ""). No link is ever searched for outside.
const NUMBER = String.raw`[+-]?\d{1,3}[.,]\d{2,}`, PAIR = new RegExp(`^\\(?\\s*(${NUMBER})\\s*°?\\s*([NS]?)\\s*[,;/ ]\\s*(${NUMBER})\\s*°?\\s*([EOW]?)\\s*\\)?$`, "i");
const DEGREES = /^(\d{1,2})\s*°\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|''|′′)\s*)?([NS])[\s,;/]*(\d{1,3})\s*°\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|''|′′)\s*)?([EOW])$/i;
const toNumber = (text) => Number(String(text || 0).replace(",", "."));
const place = (latitude, longitude, name = "") => (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 && (latitude || longitude) ? { latitude, longitude, name } : null);
function coordinates(text, name) {
  const plain = String(text || "").trim(), pair = PAIR.exec(plain), degrees = pair ? null : DEGREES.exec(plain);
  if (pair) return place(toNumber(pair[1]) * (/s/i.test(pair[2]) ? -1 : 1), toNumber(pair[3]) * (/w/i.test(pair[4]) ? -1 : 1), name);
  if (!degrees) return null;
  const angle = (at, minus) => (toNumber(degrees[at]) + toNumber(degrees[at + 1]) / 60 + toNumber(degrees[at + 2]) / 3600) * (minus.test(degrees[at + 3]) ? -1 : 1);
  return place(angle(1, /s/i), angle(5, /w/i), name);
}
const words = (text) => { try { return decodeURIComponent(String(text).replace(/\+/g, " ")).trim(); } catch (error) { return ""; } };
export function pastedPlace(text) {
  const plain = String(text || "").trim(), direct = coordinates(plain);
  if (direct) return direct;
  if (/^geo:/i.test(plain)) return coordinates(plain.slice(4).split(/[?;]/)[0]) || { unread: true };
  const inside = /\bhttps?:\/\/\S*/i.exec(plain) || /(?:^|\s)((?:[\w-]+\.)+(?:com|org|net|gl|de|eu|at|ch|fr|nl|be|uk|it|es|dk|no|se|cz|me|io|app)[/?#]\S*|www\.\S+)/.exec(plain);      // "Share" on a phone puts a name before the link
  if (!inside) return null;
  const written = inside[1] || inside[0]; let link; try { link = new URL(/^http/i.test(written) ? written : "https://" + written); } catch (error) { return { unread: true }; }
  const value = (key) => link.searchParams.get(key) || "", path = link.pathname, hash = link.hash.slice(1), named = words((/\/place\/([^/@]+)/.exec(path) || [])[1] || "");
  const name = coordinates(named) ? "" : named, pin = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(path), isRoute = /\/dir\//.test(path) && !value("destination");
  if (isRoute) return { unread: true };      // two or more places: which one is meant?
  if (pin) return place(Number(pin[1]), Number(pin[2]), name) || { unread: true };
  if (value("mlat") && value("mlon")) return place(Number(value("mlat")), Number(value("mlon"))) || { unread: true };
  let question = name;
  for (const key of ["ll", "coordinate", "destination", "daddr", "query", "q", "address"]) { const found = coordinates(value(key), key === "ll" && !coordinates(value("q")) ? value("q") : ""); if (found) return found; if (key !== "ll" && key !== "coordinate") question = question || value(key); }
  const middle = /\/@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(path) || /(?:^|&)map=[\d.]+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/.exec(hash) || /(?:^|&)spot=(-?\d+\.\d+),(-?\d+\.\d+)/.exec(hash) || /^(-?\d+\.\d+)~(-?\d+\.\d+)$/.exec(value("cp")) || /^(-?\d+\.\d+),(-?\d+\.\d+)/.exec(value("map"));
  if (question) return { unread: true, words: question };      // the words are the place, the middle only the view
  return (middle && place(Number(middle[1]), Number(middle[2]))) || { unread: true };
}
